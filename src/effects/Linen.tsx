import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useElementSize } from "../lib/hooks";
import { clamp, hexToRgb } from "../lib/math";
import { createProgram, fitCanvas, loadTexture, uniforms } from "../lib/webgl";
import { fullPhoto } from "../lib/photo";
import "./Linen.css";

export interface Sheet { image: string; title: string; detail: string; to: string }

const SHEET_WIDTH = 360;
const BREEZE = 0.85;
const LINEN_COLOR = hexToRgb("#F4F1EA");
const ROPE_COLOR = hexToRgb("#E7DCC6");
const PEG_COLOR = hexToRgb("#C79A6B");

/** Linen border around each photo, as a share of the sheet width. */
const MARGIN = 0.07;
/** Where the two pegs sit across a sheet, as a share of its width. */
const PEG_LEFT = 0.14;
const PEG_RIGHT = 0.86;

const SMALL_BELOW = 700;
const CLOTH_COLS = 36;
const CLOTH_ROWS = 44;
const ROPE_SEGMENTS = 220;
/** Pointer travel, in px, after which a press is a drag and not a click. */
const CLICK_SLOP = 6;

interface RopePoint { x: number; y: number; /** The stretch after this point is held taut by a sheet. */ taut: boolean }
interface Peg { x: number; sheet: number; side: 0 | 1 }

/** Sizes in CSS px for a line of `count` sheets in a container `width` wide. */
function lineLayout(width: number, count: number) {
  const small = width < SMALL_BELOW;
  const sheetWidth = small ? Math.min(240, width * 0.62) : SHEET_WIDTH;
  const gap = sheetWidth * 0.18;
  const pad = small ? 24 : 64;
  return {
    sheetWidth,
    sheetHeight: sheetWidth * 1.32,
    gap,
    pad,
    track: pad * 2 + count * sheetWidth + (count - 1) * gap,
    ropeY: small ? 46 : 64,
    captionGap: small ? 18 : 28,
    ropeThickness: small ? 5 : 7,
  };
}

/** Two triangles per cell of a unit grid. */
function clothGrid() {
  const points: number[] = [];
  for (let row = 0; row < CLOTH_ROWS; row++) {
    for (let col = 0; col < CLOTH_COLS; col++) {
      const x0 = col / CLOTH_COLS, x1 = (col + 1) / CLOTH_COLS;
      const y0 = row / CLOTH_ROWS, y1 = (row + 1) / CLOTH_ROWS;
      points.push(x0, y0, x1, y0, x0, y1, x1, y0, x1, y1, x0, y1);
    }
  }
  return new Float32Array(points);
}

/** Height of the rope at `x`: a shallow parabola between each pair of pegs. */
function ropeHeight(points: RopePoint[], x: number) {
  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i], to = points[i + 1];
    if (x < from.x || x > to.x) continue;
    const span = to.x - from.x;
    const t = span > 0 ? (x - from.x) / span : 0;
    const sag = from.taut ? span * 0.012 : Math.min(span * 0.075, 46);
    return from.y + (to.y - from.y) * t + sag * 4 * t * (1 - t);
  }
  return points.length ? points[points.length - 1].y : 0;
}

/** Room photos printed on sheets, pegged to a line that slides with the page and can be dragged. */
export function Linen({ sheets }: { sheets: Sheet[] }) {
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const captionRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [webglFailed, setWebglFailed] = useState(false);
  const { w: width } = useElementSize(rootRef, { w: 1440, h: 860 });

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const gl = canvas.getContext("webgl", { antialias: true, premultipliedAlpha: false, alpha: true });
    const clothProgram = gl && createProgram(gl, CLOTH_VERTEX, CLOTH_FRAGMENT);
    const ropeProgram = gl && createProgram(gl, ROPE_VERTEX, ROPE_FRAGMENT);
    const pegProgram = gl && createProgram(gl, PEG_VERTEX, PEG_FRAGMENT);
    if (!gl || !clothProgram || !ropeProgram || !pegProgram) { setWebglFailed(true); return; }

    const cloth = uniforms(gl, clothProgram, ["res", "rect", "t", "phase", "amp", "slope", "tex", "imgSize", "linen", "margin"]);
    const rope = uniforms(gl, ropeProgram, ["res", "rope", "thick"]);
    const peg = uniforms(gl, pegProgram, ["res", "rect", "rot", "peg", "seed"]);
    const clothPoint = gl.getAttribLocation(clothProgram, "a");
    const ropePoint = gl.getAttribLocation(ropeProgram, "a");
    const ropeCoord = gl.getAttribLocation(ropeProgram, "b");
    const pegPoint = gl.getAttribLocation(pegProgram, "a");

    const grid = clothGrid();
    const clothBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, clothBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW);
    const pegBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pegBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);

    // The rope is a strip: two points per step, each with (distance along, side).
    const ropePoints = new Float32Array((ROPE_SEGMENTS + 1) * 4);
    const ropeCoords = new Float32Array((ROPE_SEGMENTS + 1) * 4);
    const ropePointBuffer = gl.createBuffer();
    const ropeCoordBuffer = gl.createBuffer();

    const textures = sheets.map((s) => loadTexture(gl, s.image, [230, 226, 218]));
    const phases = sheets.map((_, i) => i * 1.7 + 0.4);
    /** How hard each sheet is fluttering, eased towards its target. */
    const flutter = sheets.map(() => BREEZE);

    const startTime = performance.now();
    let frame = 0;
    let lastTime = startTime;
    let offset = 0;
    let lastOffset = 0;
    let dragOffset = 0;
    let momentum = 0;
    let dragging = false;
    let pointerX = 0;
    let travelled = 0;
    let hovered = -1;

    const pageProgress = () => {
      const box = root.getBoundingClientRect();
      return clamp((window.innerHeight - box.top) / (window.innerHeight + box.height), 0, 1);
    };

    const sheetAt = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const line = lineLayout(canvas.clientWidth, sheets.length);
      if (y <= line.ropeY || y >= line.ropeY + line.sheetHeight + 20) return -1;
      return sheets.findIndex((_, i) => {
        const left = line.pad + i * (line.sheetWidth + line.gap) + offset;
        return x > left && x < left + line.sheetWidth;
      });
    };

    const onPointerDown = (event: PointerEvent) => {
      dragging = true;
      pointerX = event.clientX;
      momentum = 0;
      travelled = 0;
    };
    const onPointerUp = () => { dragging = false; };
    const onPointerMove = (event: PointerEvent) => {
      if (dragging) {
        const moved = event.clientX - pointerX;
        pointerX = event.clientX;
        dragOffset += moved;
        momentum = moved;
        travelled += Math.abs(moved);
      }
      hovered = sheetAt(event);
      canvas.style.cursor = dragging ? "grabbing" : hovered >= 0 ? "pointer" : "grab";
    };
    const onClick = () => {
      if (travelled > CLICK_SLOP) return;
      const sheet = sheets[hovered];
      if (sheet) navigate(sheet.to);
    };
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("click", onClick);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointermove", onPointerMove);

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const time = (now - startTime) / 1000;
      const dpr = fitCanvas(canvas);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const line = lineLayout(w, sheets.length);
      const sheetLeft = (i: number) => line.pad + i * (line.sheetWidth + line.gap) + offset;

      // Slide: page scroll sets the resting place, dragging adds to it.
      const overflow = Math.max(0, line.track - w);
      if (!dragging) {
        dragOffset += momentum;
        momentum *= 0.92;
      }
      dragOffset = clamp(dragOffset, -overflow - 40, overflow + 40);
      const target = clamp(-pageProgress() * overflow * 1.15 + overflow * 0.05 + dragOffset, -overflow, 0);
      offset += (target - offset) * Math.min(1, dt * 6);
      const speed = Math.abs(offset - lastOffset);
      lastOffset = offset;

      // Rope: pinned off both edges, lifted slightly towards the sides, bobbing at each peg.
      const lift = (x: number) => -(((x - w / 2) / (w * 0.9)) ** 2) * 26;
      const points: RopePoint[] = [{ x: -60, y: line.ropeY - 34, taut: false }];
      const pegs: Peg[] = [];
      sheets.forEach((_, i) => {
        for (const side of [0, 1] as const) {
          const x = sheetLeft(i) + line.sheetWidth * (side ? PEG_RIGHT : PEG_LEFT);
          const bob = Math.sin(time * 1.4 + phases[i] + side) * 1.6 * flutter[i];
          points.push({ x, y: line.ropeY + 18 + lift(x) + bob, taut: side === 0 });
          pegs.push({ x, sheet: i, side });
        }
      });
      points.push({ x: w + 60, y: line.ropeY - 34, taut: false });

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // Sheets, and the captions that follow them.
      gl.disable(gl.BLEND);
      gl.useProgram(clothProgram);
      gl.enableVertexAttribArray(clothPoint);
      gl.bindBuffer(gl.ARRAY_BUFFER, clothBuffer);
      gl.vertexAttribPointer(clothPoint, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(cloth.res, w * dpr, h * dpr);
      gl.uniform1f(cloth.t, time);
      gl.uniform1f(cloth.margin, MARGIN);
      gl.uniform1i(cloth.tex, 0);
      gl.uniform3f(cloth.linen, ...LINEN_COLOR);
      sheets.forEach((_, i) => {
        const left = sheetLeft(i);
        const targetFlutter = BREEZE * (1 + Math.min(1.6, speed * 0.08)) * (hovered === i ? 1.9 : 1);
        flutter[i] += (targetFlutter - flutter[i]) * Math.min(1, dt * 2.5);

        const leftPegY = ropeHeight(points, left + line.sheetWidth * PEG_LEFT);
        const rightPegY = ropeHeight(points, left + line.sheetWidth * PEG_RIGHT);
        const slope = (rightPegY - leftPegY) / (PEG_RIGHT - PEG_LEFT);
        const top = leftPegY - slope * PEG_LEFT - 3;

        const caption = captionRefs.current[i];
        if (caption) caption.style.transform = `translate3d(${left}px, ${top + line.sheetHeight + line.captionGap}px, 0)`;
        if (left > w + 50 || left + line.sheetWidth < -50) return;

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textures[i].tex);
        gl.uniform2f(cloth.imgSize, textures[i].w, textures[i].h);
        gl.uniform4f(cloth.rect, left * dpr, top * dpr, line.sheetWidth * dpr, line.sheetHeight * dpr);
        gl.uniform1f(cloth.slope, slope * dpr);
        gl.uniform1f(cloth.phase, phases[i]);
        gl.uniform1f(cloth.amp, flutter[i]);
        gl.drawArrays(gl.TRIANGLES, 0, grid.length / 2);
      });
      gl.disableVertexAttribArray(clothPoint);

      // Rope.
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      const halfWidth = line.ropeThickness * 0.5 + 1;
      const edge = halfWidth / (line.ropeThickness * 0.5);
      let length = 0, lastX = 0, lastY = 0;
      for (let i = 0; i <= ROPE_SEGMENTS; i++) {
        const x = -40 + ((w + 80) * i) / ROPE_SEGMENTS;
        const y = ropeHeight(points, x);
        const rise = ropeHeight(points, x + 1) - y;
        const norm = Math.hypot(rise, 1);
        const normalX = -rise / norm, normalY = 1 / norm;
        if (i > 0) length += Math.hypot(x - lastX, y - lastY);
        lastX = x;
        lastY = y;
        ropePoints.set([
          (x + normalX * halfWidth) * dpr, (y + normalY * halfWidth) * dpr,
          (x - normalX * halfWidth) * dpr, (y - normalY * halfWidth) * dpr,
        ], i * 4);
        ropeCoords.set([length, edge, length, -edge], i * 4);
      }
      gl.useProgram(ropeProgram);
      gl.uniform2f(rope.res, w * dpr, h * dpr);
      gl.uniform3f(rope.rope, ...ROPE_COLOR);
      gl.uniform1f(rope.thick, line.ropeThickness);
      gl.bindBuffer(gl.ARRAY_BUFFER, ropePointBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, ropePoints, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(ropePoint);
      gl.vertexAttribPointer(ropePoint, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, ropeCoordBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, ropeCoords, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(ropeCoord);
      gl.vertexAttribPointer(ropeCoord, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (ROPE_SEGMENTS + 1) * 2);
      gl.disableVertexAttribArray(ropePoint);
      gl.disableVertexAttribArray(ropeCoord);

      // Pegs.
      gl.useProgram(pegProgram);
      gl.uniform2f(peg.res, w * dpr, h * dpr);
      gl.uniform3f(peg.peg, ...PEG_COLOR);
      gl.bindBuffer(gl.ARRAY_BUFFER, pegBuffer);
      gl.enableVertexAttribArray(pegPoint);
      gl.vertexAttribPointer(pegPoint, 2, gl.FLOAT, false, 0, 0);
      const pegWidth = Math.max(12, line.sheetWidth * 0.05);
      const pegHeight = pegWidth * 3.7;
      pegs.forEach(({ x, sheet, side }, i) => {
        if (x < -40 || x > w + 40) return;
        const y = ropeHeight(points, x);
        const tilt = (Math.sin(time * 1.4 + phases[sheet] + side) * 0.05 + (side ? 0.04 : -0.04)) * flutter[sheet];
        gl.uniform4f(peg.rect, (x - pegWidth / 2) * dpr, (y - pegHeight * 0.42) * dpr, pegWidth * dpr, pegHeight * dpr);
        gl.uniform1f(peg.rot, tilt);
        gl.uniform1f(peg.seed, (i * 0.37) % 1);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      });
      gl.disableVertexAttribArray(pegPoint);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("click", onClick);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointermove", onPointerMove);
      textures.forEach((t) => gl.deleteTexture(t.tex));
      [clothBuffer, pegBuffer, ropePointBuffer, ropeCoordBuffer].forEach((b) => gl.deleteBuffer(b));
      [clothProgram, ropeProgram, pegProgram].forEach((p) => gl.deleteProgram(p));
    };
  }, [sheets, navigate]);

  const line = lineLayout(width, sheets.length);

  return (
    <div ref={rootRef} className={width < SMALL_BELOW ? "linen-root linen-small" : "linen-root"}>
      {webglFailed ? (
        <div className="linen-still" style={{ top: line.ropeY + 16, gap: line.gap, paddingLeft: line.pad }}>
          {sheets.map((s) => (
            <div key={s.to} className="linen-still-sheet" style={{ width: line.sheetWidth, height: line.sheetHeight, padding: line.sheetWidth * MARGIN }}>
              <img src={fullPhoto(s.image)} alt={s.title} />
            </div>
          ))}
        </div>
      ) : (
        <canvas ref={canvasRef} className="linen-canvas" />
      )}
      {sheets.map((s, i) => (
        <Link
          key={s.to}
          ref={(el) => { captionRefs.current[i] = el; }}
          to={s.to}
          className="linen-caption"
          style={{
            width: line.sheetWidth,
            transform: webglFailed ? `translate(${line.pad + i * (line.sheetWidth + line.gap)}px, ${line.ropeY + 16 + line.sheetHeight + 28}px)` : undefined,
          }}
        >
          <div className="linen-title">{s.title}</div>
          {s.detail && <div className="linen-detail">{s.detail}</div>}
        </Link>
      ))}
    </div>
  );
}

/** Billows a flat grid like cloth: still at the pegs, looser towards the hem. */
const CLOTH_VERTEX = `
attribute vec2 a;
uniform vec2 res;
uniform vec4 rect;
uniform float t;
uniform float phase;
uniform float amp;
uniform float slope;
varying vec2 vUv;
varying float vLight;
varying float vSpec;
void main(){
  vec2 uv = a;
  float f = pow(uv.y, 1.15);
  float w = rect.z, h = rect.w;
  float s1 = sin(uv.x*5.5 + t*1.5 + phase);
  float s2 = sin(uv.x*12.0 - t*2.2 + phase*1.7);
  float s3 = sin(uv.y*4.0 + t*1.05 + phase*0.6);
  float z = amp * f * (s1*0.6 + s2*0.22 + s3*0.25) * w * 0.12;
  float dzdu = amp * f * (cos(uv.x*5.5 + t*1.5 + phase)*5.5*0.6 + cos(uv.x*12.0 - t*2.2 + phase*1.7)*12.0*0.22) * w * 0.12;
  float dzdv = amp * (1.15*pow(max(uv.y,1e-3),0.15)*(s1*0.6 + s2*0.22 + s3*0.25) + f*cos(uv.y*4.0 + t*1.05 + phase*0.6)*4.0*0.25) * w * 0.12;
  vec2 pos = rect.xy + vec2(uv.x*w, uv.y*h);
  pos.y += slope*uv.x;
  pos.x += amp * f * sin(t*0.8 + phase) * w * 0.035;
  pos.y -= abs(z) * 0.12 * f;
  vec2 c = res*0.5;
  pos += (pos - c) * z * 0.00045;
  vec3 n = normalize(vec3(-dzdu/w, -dzdv/h, 1.0));
  vec3 L = normalize(vec3(-0.45, -0.55, 0.85));
  vLight = clamp(dot(n, L), 0.0, 1.0);
  vec3 hv = normalize(L + vec3(0.0,0.0,1.0));
  vSpec = pow(clamp(dot(n, hv),0.0,1.0), 40.0);
  vUv = uv;
  gl_Position = vec4(pos.x/res.x*2.0-1.0, 1.0-pos.y/res.y*2.0, 0.0, 1.0);
}`;

/** Linen border, photo, weave and light. */
const CLOTH_FRAGMENT = `
precision highp float;
uniform sampler2D tex;
uniform vec2 imgSize;
uniform vec4 rect;
uniform vec3 linen;
uniform float margin;
varying vec2 vUv;
varying float vLight;
varying float vSpec;
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }
void main(){
  vec3 col = linen;
  vec2 m = vec2(margin, margin*rect.z/rect.w);
  vec2 inner = (vUv - m)/(1.0 - 2.0*m);
  if(inner.x > 0.0 && inner.x < 1.0 && inner.y > 0.0 && inner.y < 1.0){
    float ra = rect.z/rect.w * (1.0-2.0*m.x)/(1.0-2.0*m.y);
    float ri = imgSize.x/max(imgSize.y,1.0);
    vec2 s = ra > ri ? vec2(1.0, ri/ra) : vec2(ra/ri, 1.0);
    vec2 iuv = (inner-0.5)*s + 0.5;
    vec3 photo = texture2D(tex, iuv).rgb;
    float edge = smoothstep(0.0, 0.012, min(min(inner.x, 1.0-inner.x), min(inner.y, 1.0-inner.y)));
    col = mix(linen, photo*0.94 + linen*0.06, edge*0.95);
  }
  vec2 px = vUv*rect.zw;
  float warp = sin(px.x*2.2)*0.5+0.5;
  float weft = sin(px.y*2.2)*0.5+0.5;
  col *= 0.975 + 0.035*mix(warp, weft, step(0.5, fract(px.x*0.35+px.y*0.35)));
  col *= 0.985 + 0.03*hash(floor(px*0.8));
  float hem = smoothstep(0.0, 0.022, vUv.y);
  col *= mix(0.86, 1.0, hem);
  col *= 0.74 + 0.34*vLight;
  col += vSpec*0.07;
  gl_FragColor = vec4(col, 1.0);
}`;

const ROPE_VERTEX = `
attribute vec2 a;
attribute vec2 b;
uniform vec2 res;
varying vec2 vR;
void main(){
  vR = b;
  gl_Position = vec4(a.x/res.x*2.0-1.0, 1.0-a.y/res.y*2.0, 0.0, 1.0);
}`;

/** Twisted strands. */
const ROPE_FRAGMENT = `
precision highp float;
uniform vec3 rope;
uniform float thick;
varying vec2 vR;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  float v = vR.y;
  float u = vR.x;
  float av = abs(v);
  if(av > 1.0) discard;
  float zc = sqrt(max(0.0, 1.0 - v*v));
  float pitch = thick*1.55;
  float ph = (u + asin(clamp(v,-1.0,1.0))/1.5708*thick*0.95)/pitch;
  float s = fract(ph);
  float ridge = sin(s*3.14159);
  float groove = smoothstep(0.0, 0.18, s)*smoothstep(1.0, 0.82, s);
  float fib = hash(vec2(floor(ph*9.0), floor((v+1.0)*7.0)));
  float hair = hash(vec2(floor(u*2.3), floor(v*11.0)));
  float light = 0.42 + 0.62*clamp(zc*0.85 - v*0.35, 0.0, 1.0);
  vec3 col = rope * light * (0.62 + 0.38*ridge) * (0.82 + 0.18*groove);
  col *= 0.9 + 0.2*fib;
  col += (hair - 0.5)*0.05;
  float spec = pow(clamp(zc - v*0.5, 0.0, 1.0), 10.0)*ridge*0.18;
  col += spec;
  float alpha = smoothstep(1.0, 0.78, av);
  gl_FragColor = vec4(col, alpha);
}`;

const PEG_VERTEX = `
attribute vec2 a;
uniform vec2 res;
uniform vec4 rect;
uniform float rot;
varying vec2 vUv;
void main(){
  vUv = a;
  vec2 c = rect.xy + rect.zw*0.5;
  vec2 p = (a - 0.5)*rect.zw;
  float cs = cos(rot), sn = sin(rot);
  p = vec2(p.x*cs - p.y*sn, p.x*sn + p.y*cs);
  p += c;
  gl_Position = vec4(p.x/res.x*2.0-1.0, 1.0-p.y/res.y*2.0, 0.0, 1.0);
}`;

/** Wooden peg with a metal spring. */
const PEG_FRAGMENT = `
precision highp float;
uniform vec3 peg;
uniform vec4 rect;
uniform float seed;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r; }
void main(){
  vec2 sz = rect.zw;
  vec2 p = (vUv - 0.5)*sz;
  float y = vUv.y;
  float halfW = sz.x*0.5*mix(0.78, 0.6, smoothstep(0.55, 1.0, y));
  float body = sdBox(vec2(p.x, p.y), vec2(halfW, sz.y*0.5), halfW*0.9);
  float sy = sz.y*(0.40 - 0.5);
  float spring = sdBox(vec2(p.x, p.y - sy), vec2(sz.x*0.5, sz.y*0.055), sz.y*0.03);
  float d = min(body, spring);
  float aa = 0.8;
  float alpha = 1.0 - smoothstep(-aa, aa, d);
  if(alpha <= 0.0) discard;
  vec3 col;
  if(spring < 0.5 && spring <= body + 1.5){
    float bands = 0.5 + 0.5*sin((p.y - sy)/(sz.y*0.11)*18.85);
    float cyl = 1.0 - pow(abs(p.x)/(sz.x*0.5), 2.0);
    col = vec3(0.58, 0.6, 0.62)*(0.55 + 0.45*cyl) * (0.75 + 0.25*bands);
    col += pow(cyl, 8.0)*0.35;
  } else {
    vec2 g = vec2(p.x/sz.x*6.0 + seed*3.1, y*1.4);
    float grain = noise(vec2(g.x*2.2 + noise(g*vec2(1.0,3.0))*1.6, g.y*2.0));
    float rings = 0.5 + 0.5*sin((g.x + noise(g*vec2(0.8,2.5))*1.2)*9.0);
    float pores = noise(vec2(p.x*0.9, p.y*0.12 + seed*9.0));
    col = peg * (0.8 + 0.22*grain) * (0.9 + 0.1*rings) * (0.94 + 0.06*pores);
    float cyl = 1.0 - pow(abs(p.x)/max(halfW,1.0), 2.0);
    col *= 0.62 + 0.45*clamp(cyl, 0.0, 1.0) + 0.06*sign(-p.x);
    float split = 1.0 - smoothstep(0.0, 0.9, abs(p.x)) * 1.0;
    col *= 1.0 - 0.35*split*step(0.5, y);
    float groove = smoothstep(0.62, 0.66, y)*(1.0 - smoothstep(0.7, 0.74, y));
    col *= 1.0 - 0.28*groove;
    col *= mix(1.0, 0.82, smoothstep(0.88, 1.0, y));
  }
  gl_FragColor = vec4(col, alpha);
}`;
