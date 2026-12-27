import { useEffect, useRef, useState } from "react";
import { clamp, hexToRgb, smoothstep } from "../lib/math";
import { createProgram, fitCanvas, loadTexture, uniforms } from "../lib/webgl";
import "./Peephole.css";

const LENS_SIZE = 26; // 60px overall diameter including the rim; 44px on mobile.
const MOBILE_LENS_SIZE = 18;
const FISHEYE = 0.65;
const BRASS = "#C9A15B";
const POINTER_TRAVEL = 6;
// Viewer position in the transparent cutout, measured from its top left.
const DOOR_PEEPHOLE = { x: 0.50845, y: 0.31229 };
const DOOR_ASPECT = 710 / 1489;
const DOOR_TOP = 24;
const MOBILE_DOOR_WIDTH = 0.9;
// On phones the lens starts to grow while the door is still scrolling in, with this much of it showing.
const MOBILE_DOOR_SHOWING = 0.7;
const MOBILE_START_PROGRESS = 0.1;

const VERTEX = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;

const FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tView; uniform sampler2D tDoor;
uniform vec2 sView; uniform vec2 res;
uniform vec2 center; uniform float radius; uniform float fish; uniform vec2 look;
uniform vec4 doorRect; uniform float rimWidth;
uniform vec3 brass, wall; uniform float vivid;

// Like CSS object-fit: cover, zoomed by z.
vec2 coverAtRatio(vec2 uv, vec2 img, float z, float ra){
  float ri = img.x/max(img.y,1.0);
  vec2 s = ra > ri ? vec2(1.0, ri/ra) : vec2(ra/ri, 1.0);
  vec2 c = (uv-0.5)*s/z + 0.5;
  return vec2(c.x, 1.0-c.y);
}
vec2 cover(vec2 uv, vec2 img, float z){ return coverAtRatio(uv, img, z, res.x/res.y); }

void main(){
  vec2 px = vUv*res;
  vec2 d = px - center;
  float r = length(d);
  float ring = rimWidth;
  vec3 col;
  if(r < radius){
    // The view through the glass: bent, colour-split, darker at the rim, with a soft reflection.
    vec2 n = d/radius;
    float k = length(n);
    float bend = mix(1.0, pow(k, 1.0 + fish*1.6)/max(k,1e-4), fish);
    // Fit the room inside the small lens, then blend into the full-screen framing.
    vec2 lensUv = vec2(0.5) + n*bend*0.5 - look*0.025;
    vec2 uvv = mix(lensUv, vUv, vivid);
    float viewRatio = mix(1.0, res.x/res.y, vivid);
    float zoom = 1.0 + fish*0.25;
    float red = texture2D(tView, coverAtRatio(uvv + n*0.003*fish, sView, zoom, viewRatio)).r;
    float green = texture2D(tView, coverAtRatio(uvv + n*0.001*fish, sView, zoom, viewRatio)).g;
    float blue = texture2D(tView, coverAtRatio(uvv - n*0.002*fish, sView, zoom, viewRatio)).b;
    col = vec3(red, green, blue);
    col *= mix(1.0, 0.55, smoothstep(0.55, 1.0, k)*fish);
    col += (1.0 - smoothstep(0.0, 0.75, length(n - vec2(-0.35, 0.42))))*0.1*fish;
    float l = dot(col, vec3(0.299,0.587,0.114));
    col = mix(vec3(l), col, 1.0 + 0.16*vivid);
    col = (col - 0.5)*(1.0 + 0.1*vivid) + 0.5 + 0.015*vivid;
  } else if(r < radius + ring){
    // The brass ring, lit from the upper left.
    float t = (r - radius)/ring;
    float h = sin(t*3.14159);
    vec2 n = normalize(d);
    float light = dot(vec3(n*(t-0.5)*2.0, h), normalize(vec3(-0.5, 0.6, 0.8)));
    col = brass*(0.55 + 0.55*clamp(light,0.0,1.0));
    col += pow(clamp(light,0.0,1.0), 18.0)*0.28;
    col *= 0.85 + 0.15*h;
  } else {
    // Composite genuine alpha onto the exact same wall as the text above.
    // Sampling outside the cutout must stay transparent rather than clamp its edges.
    vec2 doorUv = (px - doorRect.xy) / doorRect.zw;
    doorUv.y = 1.0 - doorUv.y;
    vec4 door = vec4(0.0);
    if (doorUv.x >= 0.0 && doorUv.x <= 1.0 && doorUv.y >= 0.0 && doorUv.y <= 1.0) {
      door = texture2D(tDoor, doorUv);
    }
    float s = smoothstep(radius+ring, radius+ring+radius*0.9, r);
    col = mix(wall, door.rgb*(0.82 + 0.18*s), door.a);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

const UNIFORMS = ["tView", "tDoor", "sView", "res", "center", "radius", "fish", "look", "brass", "wall", "doorRect", "vivid", "rimWidth"] as const;

interface PeepholeProps {
  view: string;
  door: string;
  caption: string;
  headline: string;
  subline: string;
}

/** A door with a peephole. Scrolling grows and centres the lens until the room fills the screen. */
export function Peephole({ view, door, caption, headline, subline }: PeepholeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const measure = () => {
      const root = rootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      const stageHeight = root.querySelector<HTMLElement>(".peephole-stage")?.offsetHeight ?? window.innerHeight;
      // Scroll the extra door height into view before starting the pinned reveal.
      const overflow = Math.max(0, stageHeight - window.innerHeight);
      const end = overflow + Math.max(1, rect.height - stageHeight);
      let start = overflow;
      if (rect.width < 700) {
        const doorHeight = (rect.width * MOBILE_DOOR_WIDTH) / DOOR_ASPECT;
        const growFrom = doorHeight * MOBILE_DOOR_SHOWING + DOOR_TOP - window.innerHeight;
        // Progress runs a little ahead of the visible growth, so begin it slightly sooner.
        start = Math.min(overflow, (growFrom - end * MOBILE_START_PROGRESS) / (1 - MOBILE_START_PROGRESS));
      }
      progressRef.current = clamp((-rect.top - start) / (end - start), 0, 1);
      setProgress(progressRef.current);
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: true });
    const program = gl && createProgram(gl, VERTEX, FRAGMENT);
    if (!gl || !program) {
      setWebglFailed(true);
      return;
    }

    gl.useProgram(program);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const u = uniforms(gl, program, UNIFORMS);
    gl.uniform1i(u.tView, 0);
    gl.uniform1i(u.tDoor, 1);
    gl.uniform3f(u.brass, ...hexToRgb(BRASS));
    gl.uniform3f(u.wall, ...hexToRgb(getComputedStyle(canvas).getPropertyValue("--welcome-wall").trim() || "#ececea"));
    const viewTexture = loadTexture(gl, view, [120, 170, 200]);
    const doorTexture = loadTexture(gl, door, [89, 48, 30]);

    // Pointer position over the canvas, -1 to 1 on each axis, and the eased values that follow it.
    const pointer = { x: 0, y: 0 };
    const eased = { x: 0, y: 0, progress: 0 };
    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
      pointer.y = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
    };
    window.addEventListener("pointermove", onPointerMove);

    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const dpr = fitCanvas(canvas);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      eased.x += (pointer.x - eased.x) * 0.06;
      eased.y += (pointer.y - eased.y) * 0.06;
      eased.progress += (progressRef.current - eased.progress) * 0.12;

      const open = smoothstep(0.08, 0.86, eased.progress);
      const closed = 1 - open; // fades out the lens distortion and the pointer drift
      const compact = width < 700;
      // Match the old photograph's visible door width; show its complete top frame.
      const baseDoorWidth = compact ? width * MOBILE_DOOR_WIDTH : 0.736 * Math.max(width, height * (2 / 3));
      const baseDoorHeight = baseDoorWidth / DOOR_ASPECT;
      const eyeY = DOOR_TOP + baseDoorHeight * DOOR_PEEPHOLE.y;
      const doorWidth = baseDoorWidth * (1 + eased.progress * 0.375);
      const doorHeight = doorWidth / DOOR_ASPECT;
      const doorTop = eyeY - doorHeight * DOOR_PEEPHOLE.y;
      const doorLeft = width * 0.5 - doorWidth * DOOR_PEEPHOLE.x;
      const stage = canvas.parentElement;
      if (stage) stage.style.setProperty("--peephole-eye-y", `${eyeY}px`);
      const startRadius = (compact ? MOBILE_LENS_SIZE : LENS_SIZE) * dpr;
      const fullRadius = Math.hypot(width, height) * dpr * 0.62;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, viewTexture.tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, doorTexture.tex);
      gl.uniform2f(u.sView, viewTexture.w, viewTexture.h);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform4f(u.doorRect, doorLeft * dpr, (height - doorTop - doorHeight) * dpr, doorWidth * dpr, doorHeight * dpr);
      gl.uniform1f(u.rimWidth, 4 * dpr);
      const centreY = height - eyeY + (eyeY - height * 0.5) * open;
      gl.uniform2f(u.center, (width / 2 + eased.x * POINTER_TRAVEL * closed) * dpr, (centreY - eased.y * POINTER_TRAVEL * closed) * dpr);
      gl.uniform1f(u.radius, startRadius + (fullRadius - startRadius) * open * open);
      gl.uniform1f(u.fish, FISHEYE * closed);
      gl.uniform2f(u.look, eased.x * closed, -eased.y * closed);
      gl.uniform1f(u.vivid, open);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      gl.deleteTexture(viewTexture.tex);
      gl.deleteTexture(doorTexture.tex);
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
    };
  }, [view, door]);

  // Without WebGL, show the finished state: the view with its headline.
  const captionOpacity = webglFailed ? 0 : 1 - smoothstep(0.04, 0.2, progress);
  const headlineReveal = webglFailed ? 1 : smoothstep(0.7, 0.9, progress);
  const sublineOpacity = webglFailed ? 1 : smoothstep(0.8, 0.96, progress);
  const shade = (alpha: number) => `rgba(10, 14, 20, ${alpha * headlineReveal})`;

  return (
    <div ref={rootRef} className="peephole">
      <div className="peephole-stage">
        {webglFailed ? <img className="peephole-still" src={view} alt="" /> : <canvas ref={canvasRef} className="peephole-canvas" />}
        <div className="peephole-caption" style={{ opacity: captionOpacity, transform: `translateY(${(1 - captionOpacity) * -20}px)` }}>
          {caption}
        </div>
        <div className="peephole-copy" style={{ background: `linear-gradient(0deg, ${shade(0.42)} 0%, ${shade(0.16)} 22%, rgba(10, 14, 20, 0) 42%)` }}>
          <div className="peephole-headline-mask">
            <h2 className="peephole-headline" style={{ transform: `translateY(${(1 - headlineReveal) * 105}%)` }}>{headline}</h2>
          </div>
          <div className="peephole-subline" style={{ opacity: sublineOpacity }}>{subline}</div>
        </div>
      </div>
    </div>
  );
}
