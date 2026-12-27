import { cancelFrame, frame, hover, press, useMotionValue, useSpring, useTransform, useVelocity } from "motion/react";
import { useCallback, useEffect, useRef, type RefObject } from "react";
import { fullPhoto } from "../lib/photo";
import "./Pool.css";

/** Look of the water, passed to every shader pass. */
const settings = {
  u_trailRadius: 0.14,
  u_centerFade: 0.25,
  u_trailSoftness: 0.5,
  u_trailStrength: 0.9,
  u_trailDecay: 0.35,
  u_trailDisplacement: 0.03,
  u_dispersion: 0,
  u_clickSpeed: 1,
};

/** Every pointer value goes through a near-instant spring, which spreads a jump over a frame or two. */
const pointerSpring = { duration: 0 };
/** Where the pointer sits until a mouse has moved: far off the water. A tap alone therefore draws nothing, as in the original. */
const OFFSTAGE = -999;

const vertexShader = `#version 300 es
in vec2 a_position;
out vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

const header = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;
uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_deltaTime;
uniform vec4 u_mousePosition; // xy: 0-1 with y up, zw: velocity
uniform float u_mousePointerDown;
uniform float u_mouseHover;
uniform sampler2D u_texture;
uniform sampler2D u_trail;
uniform sampler2D u_clicks;
${Object.keys(settings).map((name) => `uniform float ${name};`).join("\n")}

const int SLOTS = 9; // slot 0 holds the press state, the other 8 hold one ring each
const float SIM_DETAIL = 800.0;

vec4 readSlot(int i) { return texture(u_clicks, vec2((float(i) + 0.5) / float(SLOTS), 0.5)); }

// Seconds a click ring lives.
float clickLifetime() {
  float f = mix(0.9, 0.95, u_trailDecay);
  return -3.0 / (log(f) / log(10.0)) / 60.0;
}
`;

/** Wave equation on a height field, stirred by the moving pointer. Red: height now, green: height before. */
const trailShader = `${header}
void main() {
  vec2 uv = v_uv;
  vec2 res = u_resolution / u_pixelRatio;
  float ref = sqrt(res.x * res.y);
  vec2 px = 1.0 / (res / ref * SIM_DETAIL);

  vec2 state = texture(u_trail, uv).rg;
  float left = texture(u_trail, uv - vec2(px.x, 0.0)).r;
  float right = texture(u_trail, uv + vec2(px.x, 0.0)).r;
  float down = texture(u_trail, uv - vec2(0.0, px.y)).r;
  float up = texture(u_trail, uv + vec2(0.0, px.y)).r;

  float average = (left + right + down + up) * 0.25;
  float frames = u_deltaTime * 60.0;
  float decay = pow(mix(0.95, 0.99, u_trailDecay), frames);
  float next = (average * 2.0 - state.g) * decay;

  float dist = distance(uv * res / ref, u_mousePosition.xy * res / ref);
  float stamp = 1.0 - smoothstep(u_trailRadius * (1.0 - u_trailSoftness), u_trailRadius, dist);
  float centerFade = smoothstep(0.0, u_centerFade * 0.2, dist);
  float speed = clamp(length(u_mousePosition.zw) * u_trailStrength, 0.0, 1.0);
  float press = 1.0 + u_mousePointerDown * 1.5;
  next += stamp * centerFade * u_mouseHover * speed * press * min(frames, 3.0);

  fragColor = vec4(next, state.r, 0.0, 1.0);
}`;

/** Remembers where and how long ago each click happened: xy origin, z age in seconds (-1 when free). */
const clicksShader = `${header}
void main() {
  int slot = int(clamp(floor(v_uv.x * float(SLOTS)), 0.0, float(SLOTS - 1)));

  // Slot 0: eased press value, whether it was rising, seconds since the last ring.
  vec4 press = readSlot(0);
  float cooldown = press == vec4(0.0) ? 100.0 : press.b;
  bool rising = u_mousePointerDown - press.r > 0.003;
  bool spawn = rising && press.g < 0.5 && cooldown > 0.05;

  if (slot == 0) {
    fragColor = vec4(u_mousePointerDown, rising ? 1.0 : 0.0, spawn ? 0.0 : min(cooldown + u_deltaTime, 100.0), 0.0);
    return;
  }

  vec4 next = readSlot(slot);
  if (next == vec4(0.0)) next.b = -1.0;
  if (next.b >= 0.0) {
    float age = next.b + u_deltaTime;
    next.b = age > clickLifetime() ? -1.0 : age;
  }

  // A new ring takes a free slot, or else the oldest one.
  int target = 1;
  float best = -1e9;
  for (int i = 1; i < SLOTS; i++) {
    float age = readSlot(i).b;
    float score = age < 0.0 ? 1e6 : age;
    if (score > best) { best = score; target = i; }
  }
  if (spawn && slot == target) {
    next.rg = u_mousePosition.xy;
    next.b = 0.0;
  }
  fragColor = next;
}`;

/** Draws the photo, bent by the slope of the height field plus every click ring. */
const waterShader = `${header}
vec2 coverFit(vec2 uv) {
  vec2 ratio = u_resolution / vec2(textureSize(u_texture, 0));
  return (vec2(uv.x, 1.0 - uv.y) - 0.5) * (ratio / max(ratio.x, ratio.y)) + 0.5;
}

vec2 clickRing(vec2 uv, vec2 res, float ref, vec2 origin, float age) {
  vec2 d = (uv - origin) * res / ref;
  float dist = length(d);
  if (dist < 1e-5) return vec2(0.0);

  float life = clickLifetime();
  float reach = u_trailRadius * 3.0;
  float front = reach * clamp(u_clickSpeed * age / life, 0.0, 1.0);
  float wavelength = max(0.25 * reach, 1e-4);
  float band = max(0.25 * reach, 1e-3);

  float x = dist - front;
  float envelope = exp(-(x * x) / (band * band));
  float fade = 1.0 - smoothstep(life * 0.6, life, age);
  float wave = cos(6.2831853 / wavelength * x) * envelope * fade;
  return normalize(d / dist * ref / res) * wave * u_trailStrength * 0.02;
}

void main() {
  vec2 uv = v_uv;
  vec2 res = u_resolution / u_pixelRatio;
  float ref = sqrt(res.x * res.y);
  vec2 px = 1.0 / (res / ref * SIM_DETAIL);

  float left = texture(u_trail, uv - vec2(px.x, 0.0)).r;
  float right = texture(u_trail, uv + vec2(px.x, 0.0)).r;
  float down = texture(u_trail, uv - vec2(0.0, px.y)).r;
  float up = texture(u_trail, uv + vec2(0.0, px.y)).r;
  vec2 offset = vec2(left - right, down - up) * u_trailDisplacement * ref / res;

  float life = clickLifetime();
  for (int i = 1; i < SLOTS; i++) {
    vec4 ring = readSlot(i);
    if (ring.b >= 0.0 && ring.b <= life) offset += clickRing(uv, res, ref, ring.rg, ring.b);
  }

  float r = texture(u_texture, coverFit(uv + offset * (1.0 - u_dispersion * 0.5))).r;
  vec4 g = texture(u_texture, coverFit(uv + offset));
  float b = texture(u_texture, coverFit(uv + offset * (1.0 + u_dispersion * 0.5))).b;
  fragColor = vec4(r, g.g, b, g.a);
}`;

interface PointerState { x: number; y: number; vx: number; vy: number; press: number; hover: number }

/** A float texture pair: read last frame's state from one while writing this frame's to the other. */
interface Buffer { textures: WebGLTexture[]; targets: WebGLFramebuffer[]; write: 0 | 1; w: number; h: number; scale: number; format: number; layout: number }

/** Sets up the three passes. Returns null when the browser cannot run them. */
function createWater(canvas: HTMLCanvasElement, photo: HTMLImageElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: false, antialias: false });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;

  const programs: WebGLProgram[] = [];
  const createPass = (fragment: string) => {
    const program = gl.createProgram();
    programs.push(program);
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(program, 0, "a_position");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

    gl.useProgram(program);
    const at = (name: string) => gl.getUniformLocation(program, name);
    gl.uniform1i(at("u_texture"), 0);
    gl.uniform1i(at("u_trail"), 1);
    gl.uniform1i(at("u_clicks"), 2);
    for (const [name, value] of Object.entries(settings)) gl.uniform1f(at(name), value);
    return {
      program,
      resolution: at("u_resolution"), pixelRatio: at("u_pixelRatio"), deltaTime: at("u_deltaTime"),
      mouse: at("u_mousePosition"), press: at("u_mousePointerDown"), hover: at("u_mouseHover"),
    };
  };

  const createTexture = (unit: number, min: number) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  };
  const createBuffer = (unit: number, scale: number, format: number, layout: number): Buffer => ({
    textures: [createTexture(unit, gl.LINEAR), createTexture(unit, gl.LINEAR)],
    targets: [gl.createFramebuffer(), gl.createFramebuffer()],
    write: 0, w: 0, h: 0, scale, format, layout,
  });

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const picture = createTexture(0, gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
  gl.generateMipmap(gl.TEXTURE_2D);

  const trail = createBuffer(1, 1, gl.RG16F, gl.RG);
  const clicks = createBuffer(2, 0.5, gl.RGBA16F, gl.RGBA);
  const buffers = [trail, clicks];
  const trailPass = createPass(trailShader);
  const clicksPass = createPass(clicksShader);
  const waterPass = createPass(waterShader);

  const dispose = () => {
    for (const program of programs) gl.deleteProgram(program);
    for (const { textures, targets } of buffers) {
      textures.forEach((texture) => gl.deleteTexture(texture));
      targets.forEach((target) => gl.deleteFramebuffer(target));
    }
    gl.deleteTexture(picture);
    gl.deleteBuffer(quad);
  };

  /** Matches canvas and buffers to the element. A new size clears the water. */
  let pixelRatio = 1;
  const resize = () => {
    pixelRatio = Math.max(window.devicePixelRatio, 1);
    const w = Math.floor(canvas.offsetWidth * pixelRatio);
    const h = Math.floor(canvas.offsetHeight * pixelRatio);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    buffers.forEach((buffer, i) => {
      const bw = Math.max(1, Math.floor(w * buffer.scale));
      const bh = Math.max(1, Math.floor(h * buffer.scale));
      if (buffer.w === bw && buffer.h === bh) return;
      buffer.w = bw;
      buffer.h = bh;
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.clearColor(0, 0, 0, 0);
      buffer.textures.forEach((texture, n) => {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, buffer.format, bw, bh, 0, buffer.layout, gl.HALF_FLOAT, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffer.targets[n]);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      });
    });
  };
  resize();
  const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  if (!complete || !trailPass || !clicksPass || !waterPass) { dispose(); return null; }

  type Pass = typeof waterPass;
  const draw = (pass: Pass, w: number, h: number, deltaTime: number, pointer: PointerState) => {
    gl.useProgram(pass.program);
    gl.viewport(0, 0, w, h);
    gl.uniform2f(pass.resolution, w, h);
    gl.uniform1f(pass.pixelRatio, pixelRatio);
    gl.uniform1f(pass.deltaTime, deltaTime);
    gl.uniform4f(pass.mouse, pointer.x, pointer.y, pointer.vx, pointer.vy);
    gl.uniform1f(pass.press, pointer.press);
    gl.uniform1f(pass.hover, pointer.hover);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const step = (buffer: Buffer, unit: number, pass: Pass, deltaTime: number, pointer: PointerState) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, buffer.textures[1 - buffer.write]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer.targets[buffer.write]);
    draw(pass, buffer.w, buffer.h, deltaTime, pointer);
    gl.bindTexture(gl.TEXTURE_2D, buffer.textures[buffer.write]);
    buffer.write = buffer.write === 0 ? 1 : 0;
  };
  const render = (deltaTime: number, pointer: PointerState) => {
    step(trail, 1, trailPass, deltaTime, pointer);
    step(clicks, 2, clicksPass, deltaTime, pointer);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    draw(waterPass, canvas.width, canvas.height, deltaTime, pointer);
  };

  return { render, resize, dispose };
}

/** Follows the mouse over the element, and returns a function that reads its smoothed state for the shaders. */
function useWaterPointer(hostRef: RefObject<HTMLElement | null>) {
  const box = useRef<DOMRect | null>(null);
  const clientX = useMotionValue<number | null>(null);
  const clientY = useMotionValue<number | null>(null);
  const over = useMotionValue(0);
  const pressed = useMotionValue(0);

  const rawX = useTransform(clientX, (x) => (x !== null && box.current?.width ? (x - box.current.left) / box.current.width : OFFSTAGE));
  const rawY = useTransform(clientY, (y) => (y !== null && box.current?.height ? 1 - (y - box.current.top) / box.current.height : OFFSTAGE));
  const x = useSpring(rawX, pointerSpring);
  const y = useSpring(rawY, pointerSpring);
  const smoothOver = useSpring(over, pointerSpring);
  const smoothPressed = useSpring(pressed, pointerSpring);
  const vx = useVelocity(x);
  const vy = useVelocity(y);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const measure = () => { box.current = host.getBoundingClientRect(); };
    measure();

    let latest = { x: 0, y: 0 };
    const place = () => { clientX.set(latest.x); clientY.set(latest.y); };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      latest = { x: event.clientX, y: event.clientY };
      frame.update(place);
    };

    // The first time in, land on the water without streaking across it.
    let entered = false;
    const stopHover = hover(host, () => {
      measure();
      if (!entered) { entered = true; x.jump(rawX.get()); y.jump(rawY.get()); }
      frame.update(() => over.set(1));
      return () => frame.update(() => over.set(0));
    });
    const stopPress = press(host, () => {
      frame.update(() => pressed.set(1));
      return () => frame.update(() => pressed.set(0));
    });

    const resizing = new ResizeObserver(measure);
    resizing.observe(host);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true, capture: true });
    window.addEventListener("pointermove", onMove);
    return () => {
      stopHover();
      stopPress();
      resizing.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, { capture: true });
      window.removeEventListener("pointermove", onMove);
    };
  }, [hostRef, clientX, clientY, rawX, rawY, x, y, over, pressed]);

  return useCallback((): PointerState => ({
    x: x.get(), y: y.get(), vx: vx.get(), vy: vy.get(), press: smoothPressed.get(), hover: smoothOver.get(),
  }), [x, y, vx, vy, smoothPressed, smoothOver]);
}


/** Pool water that ripples behind the pointer and rings out from every click. */
export function Pool({ image }: { image: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readPointer = useWaterPointer(hostRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let water: ReturnType<typeof createWater> = null;
    let lastTime = 0;
    let cancelled = false;

    // Drawn at the end of Motion's frame, so the water already knows where the pointer is now.
    const draw = ({ timestamp }: { timestamp: number }) => {
      water?.render(lastTime ? (timestamp - lastTime) / 1000 : 1 / 60, readPointer());
      lastTime = timestamp;
    };
    const resizing = new ResizeObserver(() => water?.resize());
    resizing.observe(canvas);

    const photo = new Image();
    photo.src = fullPhoto(image);
    photo.decode().then(() => {
      if (cancelled) return;
      water = createWater(canvas, photo);
      if (water) frame.postRender(draw, true);
    }, () => { /* Photo failed to load: the footer keeps its plain colour. */ });

    return () => {
      cancelled = true;
      cancelFrame(draw);
      resizing.disconnect();
      water?.dispose();
    };
  }, [image, readPointer]);

  return (
    <div className="pool" ref={hostRef}>
      {/* Without WebGL this stays empty and the footer's plain colour shows, as in the original. */}
      <canvas className="pool-water" ref={canvasRef} draggable={false} />
    </div>
  );
}
