import { useEffect, useLayoutEffect, useRef, useState, type RefObject, type TouchEvent } from "react";
import type { Floor } from "../content/site";
import { useElementSize } from "../lib/hooks";
import { clamp, easeInOutCubic, easeOutQuart, hexToRgb } from "../lib/math";
import { createProgram, fitCanvas, loadTexture, uniforms } from "../lib/webgl";
import "./Lift.css";

const SECONDS_PER_FLOOR = 3.5;
const FLUTES = 46;
const REFRACTION = 0.55;
const FROST = 0.6;
const GLASS_TINT = hexToRgb("#DDF3E4");
const NAME_SIZE = 200;

// One ride: doors close, the car travels, doors open (ms).
const DOORS_CLOSE = 700;
const TRAVEL = 750;
const DOORS_OPEN = 1150;
const FIRST_OPENING = 1900;

const VERTEX_SHADER = `
attribute vec2 p;
varying vec2 vUv;
void main() {
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 vUv;
uniform sampler2D fromPhoto, toPhoto;
uniform vec2 fromSize, toSize, resolution;
uniform float arrived;       // 0 = current floor, 1 = next floor
uniform float doorsOpen;     // 0 = shut, 1 = fully open
uniform float zoom;
uniform float flutes, refraction, frost;
uniform vec3 tint;
uniform float pointerX;
uniform float travel, direction, travelSpeed;

// object-fit: cover, zoomed about the centre
vec2 cover(vec2 uv, vec2 photo) {
  float screenRatio = resolution.x / resolution.y;
  float photoRatio = photo.x / max(photo.y, 1.0);
  vec2 s = screenRatio > photoRatio ? vec2(1.0, photoRatio / screenRatio) : vec2(screenRatio / photoRatio, 1.0);
  vec2 c = (uv - 0.5) * s / zoom + 0.5;
  return vec2(c.x, 1.0 - c.y);
}

// What is behind the doors: one floor, or two sliding past while travelling
vec3 scene(vec2 uv) {
  if (travel > 0.0) {
    float y = uv.y - direction * travel;
    if (y >= 0.0 && y <= 1.0) return texture2D(fromPhoto, cover(vec2(uv.x, y), fromSize)).rgb;
    return texture2D(toPhoto, cover(vec2(uv.x, clamp(y + direction, 0.0, 1.0)), toSize)).rgb;
  }
  vec3 a = texture2D(fromPhoto, cover(uv, fromSize)).rgb;
  vec3 b = texture2D(toPhoto, cover(uv, toSize)).rgb;
  return mix(a, b, smoothstep(0.0, 1.0, arrived));
}

void main() {
  vec2 uv = vUv;
  float halfGap = 0.5 * doorsOpen;
  float leftEdge = 0.5 - halfGap;
  float rightEdge = 0.5 + halfGap;
  bool onLeft = uv.x < leftEdge;
  bool onRight = uv.x > rightEdge;
  vec3 color;

  if (onLeft || onRight) {
    // Fluted glass: each vertical rib is a small lens
    float doorX = (onLeft ? uv.x + halfGap : uv.x - halfGap) * resolution.x;
    float ribWidth = max(resolution.x / flutes, 6.0);
    float rib = fract(doorX / ribWidth);
    float ribCentre = (floor(doorX / ribWidth) + 0.5) * ribWidth;
    float x = (ribCentre + (rib - 0.5) * ribWidth * (1.0 - refraction * 1.6) + (pointerX - 0.5) * ribWidth * 1.4) / resolution.x;

    float blur = frost * 0.012 + travelSpeed * 0.05;
    vec3 sum = scene(vec2(x, uv.y));
    sum += scene(vec2(x + blur * 0.6, uv.y + blur));
    sum += scene(vec2(x - blur * 0.6, uv.y - blur));
    sum += scene(vec2(x, uv.y + blur * 1.8));
    sum += scene(vec2(x, uv.y - blur * 1.8));
    sum += scene(vec2(x + blur * 1.2, uv.y));
    sum += scene(vec2(x - blur * 1.2, uv.y));
    color = sum / 7.0;

    float shade = 0.86 + 0.22 * pow(sin(rib * 3.14159), 0.7) - 0.10 * smoothstep(0.88, 1.0, rib);
    float highlight = smoothstep(0.30, 0.36, rib) * (1.0 - smoothstep(0.36, 0.46, rib)) * 0.22;
    color = mix(color * shade + highlight, tint, 0.16);

    // Bright line along the door's edge
    float edge = (onLeft ? leftEdge - uv.x : uv.x - rightEdge) * resolution.x;
    color += vec3(0.55) * (1.0 - smoothstep(0.0, 2.5, edge));
    color *= 0.93 + 0.07 * smoothstep(0.0, 40.0, edge);
  } else {
    color = scene(uv);
    float edge = min(uv.x - leftEdge, rightEdge - uv.x) * resolution.x;
    if (doorsOpen < 0.999) color *= 0.78 + 0.22 * smoothstep(0.0, 90.0, edge);
  }

  // Dark seam where the shut doors meet
  if (doorsOpen < 0.02) color *= 0.75 + 0.25 * smoothstep(0.0, 2.0, abs(uv.x - 0.5) * resolution.x);
  gl_FragColor = vec4(color, 1.0);
}`;

const UNIFORMS = [
  "toPhoto", "fromSize", "toSize", "resolution", "arrived", "doorsOpen", "zoom", "flutes", "refraction",
  "frost", "tint", "pointerX", "travel", "direction", "travelSpeed",
] as const;

interface LiftEngine {
  /** Ride to a floor. Wraps around; ignored while already moving. */
  goTo: (floor: number) => void;
  /** Ride up or down from the current floor. */
  step: (by: number) => void;
  dispose: () => void;
}

interface EngineOptions {
  photos: string[];
  introDelay: number;
  /** 0 to 1: how far through the wait before the next automatic ride. */
  progress: { current: number };
  /** A ride has begun: light up its button. */
  onDepart: (floor: number) => void;
  /** Half way there: swap the name and caption. */
  onPass: (floor: number) => void;
}

/** Draws the lift and runs its rides. Returns null when WebGL is unavailable. */
function startLift(canvas: HTMLCanvasElement, options: EngineOptions): LiftEngine | null {
  const { photos, introDelay, progress, onDepart, onPass } = options;
  const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });
  const program = gl && createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
  if (!gl || !program) return null;

  gl.useProgram(program);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const u = uniforms(gl, program, UNIFORMS);
  gl.uniform1i(u.toPhoto, 1);
  gl.uniform1f(u.refraction, REFRACTION);
  gl.uniform1f(u.frost, FROST);
  gl.uniform3f(u.tint, ...GLASS_TINT);
  const textures = photos.map((src) => loadTexture(gl, src, [40, 40, 44]));

  const openingStart = performance.now() + 450 + introDelay * 1000;
  let opening = true;
  let ride: { start: number; to: number } | null = null;
  let floor = 0;
  let passedFloor = 0;
  let restedAt = 0;
  let doorsOpen = 0;
  let arrived = 0;
  let zoom = 1.1;
  let travel = 0;
  let travelSpeed = 0;
  let direction = 1;
  let pointerX = 0.5;
  let pointerTarget = 0.5;

  const goTo = (target: number) => {
    const to = ((target % photos.length) + photos.length) % photos.length;
    if (ride || to === floor) return;
    ride = { start: performance.now(), to };
    onDepart(to);
  };

  const updateRide = (now: number) => {
    if (!ride) return;
    const elapsed = now - ride.start;
    if (elapsed < DOORS_CLOSE) {
      doorsOpen = 1 - easeInOutCubic(elapsed / DOORS_CLOSE);
    } else if (elapsed < DOORS_CLOSE + TRAVEL) {
      doorsOpen = 0;
      const t = (elapsed - DOORS_CLOSE) / TRAVEL;
      const next = easeInOutCubic(t);
      travelSpeed = Math.abs(next - travel) * 18;
      travel = next;
      direction = ride.to > floor ? 1 : -1;
      if (t > 0.5 && passedFloor !== ride.to) {
        passedFloor = ride.to;
        onPass(ride.to);
      }
    } else if (elapsed < DOORS_CLOSE + TRAVEL + DOORS_OPEN) {
      const t = (elapsed - DOORS_CLOSE - TRAVEL) / DOORS_OPEN;
      travel = 0;
      travelSpeed = 0;
      arrived = 1;
      doorsOpen = easeInOutCubic(t);
      zoom = 1.08 - 0.08 * easeOutQuart(t);
    } else {
      floor = ride.to;
      travel = 0;
      arrived = 0;
      doorsOpen = 1;
      zoom = 1;
      ride = null;
      restedAt = now;
    }
  };

  let frame = 0;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    fitCanvas(canvas);

    if (opening) {
      const t = clamp((now - openingStart) / FIRST_OPENING, 0, 1);
      doorsOpen = easeInOutCubic(t);
      zoom = 1.1 - 0.1 * easeOutQuart(t);
      if (t >= 1) {
        opening = false;
        restedAt = now;
      }
    }
    updateRide(now);
    pointerX += (pointerTarget - pointerX) * 0.05;

    const from = textures[floor];
    const to = textures[ride ? ride.to : floor];
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, from.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, to.tex);
    gl.uniform2f(u.fromSize, from.w, from.h);
    gl.uniform2f(u.toSize, to.w, to.h);
    gl.uniform2f(u.resolution, canvas.width, canvas.height);
    gl.uniform1f(u.arrived, arrived);
    gl.uniform1f(u.doorsOpen, doorsOpen);
    gl.uniform1f(u.zoom, zoom);
    gl.uniform1f(u.flutes, FLUTES * (canvas.clientWidth < 700 ? 0.55 : 1));
    gl.uniform1f(u.pointerX, pointerX);
    gl.uniform1f(u.travel, travel);
    gl.uniform1f(u.direction, direction);
    gl.uniform1f(u.travelSpeed, clamp(travelSpeed, 0, 1));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (ride) {
      progress.current = 0;
    } else if (!opening && photos.length > 1) {
      progress.current = clamp((now - restedAt) / (SECONDS_PER_FLOOR * 1000), 0, 1);
      if (progress.current >= 1) goTo(floor + 1);
    }
  };
  frame = requestAnimationFrame(draw);

  const onPointerMove = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    pointerTarget = clamp((event.clientX - box.left) / box.width, 0, 1);
  };
  window.addEventListener("pointermove", onPointerMove);

  return {
    goTo,
    step: (by) => goTo(floor + by),
    dispose: () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      textures.forEach((t) => gl.deleteTexture(t.tex));
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
    },
  };
}

/** Shrinks the name until it fits on one line. */
function useFittedScale(clip: RefObject<HTMLElement | null>, text: RefObject<HTMLElement | null>, deps: readonly unknown[]) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    if (!clip.current || !text.current) return;
    const fullWidth = text.current.scrollWidth / scale;
    const available = clip.current.clientWidth;
    const next = fullWidth > available ? Math.max(0.3, available / fullWidth) : 1;
    if (Math.abs(next - scale) > 0.01) setScale(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refit only when the text or its room changes
  }, deps);
  return scale;
}

/** Ring around the lit button, filling up until the next automatic ride. */
function ProgressRing({ progress, buttonSize }: { progress: RefObject<number>; buttonSize: number }) {
  const [value, setValue] = useState(() => progress.current);
  useEffect(() => {
    const timer = window.setInterval(() => setValue(progress.current), 80);
    return () => window.clearInterval(timer);
  }, [progress]);
  const size = buttonSize + 8;
  const circumference = Math.PI * (buttonSize + 4);
  return (
    <svg className="lift-ring" width={size} height={size}>
      <circle cx={size / 2} cy={size / 2} r={(buttonSize + 4) / 2} strokeDasharray={circumference} strokeDashoffset={circumference * (1 - value)} />
    </svg>
  );
}

export function Lift({ floors, introDelay = 0 }: { floors: Floor[]; introDelay?: number }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const engineRef = useRef<LiftEngine | null>(null);
  const progress = useRef(0);
  const touchStartY = useRef<number | null>(null);

  const [litFloor, setLitFloor] = useState(0);
  const [shownFloor, setShownFloor] = useState(0);
  const [hasRidden, setHasRidden] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const { w } = useElementSize(rootRef);

  const compact = w < 760;
  const nameSize = compact ? Math.max(64, NAME_SIZE * 0.42) : Math.min(NAME_SIZE, w * 0.16);
  const nameScale = useFittedScale(clipRef, nameRef, [shownFloor, w, nameSize]);

  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = startLift(canvasRef.current, {
      photos: floors.map((f) => f.image),
      introDelay,
      progress,
      onDepart: (floor) => { setHasRidden(true); setLitFloor(floor); },
      onPass: setShownFloor,
    });
    if (!engine) {
      setWebglFailed(true);
      return;
    }
    engineRef.current = engine;
    return () => {
      engineRef.current = null;
      engine.dispose();
    };
  }, [floors, introDelay]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const box = rootRef.current?.getBoundingClientRect();
      if (!box || box.bottom < 0 || box.top > window.innerHeight) return;
      if (event.key === "ArrowUp") engineRef.current?.step(1);
      if (event.key === "ArrowDown") engineRef.current?.step(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const onTouchStart = (event: TouchEvent) => { touchStartY.current = event.touches[0].clientY; };
  const onTouchEnd = (event: TouchEvent) => {
    if (touchStartY.current === null) return;
    const distance = event.changedTouches[0].clientY - touchStartY.current;
    if (Math.abs(distance) > 50) engineRef.current?.step(distance < 0 ? 1 : -1);
    touchStartY.current = null;
  };

  const shown = floors[shownFloor];
  const textDelay = hasRidden ? 0 : introDelay + 0.7;
  const buttonSize = compact ? 36 : 46;
  const press = (scale: number) => (event: { currentTarget: HTMLElement }) => { event.currentTarget.style.transform = `scale(${scale})`; };

  return (
    <div className={`lift${compact ? " is-compact" : ""}${webglFailed ? " is-static" : ""}`} ref={rootRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {webglFailed ? (
        <div className="lift-still">
          <img src={floors[0].image} alt="" />
          <div className="lift-still-door" />
          <div className="lift-still-door" />
        </div>
      ) : (
        <canvas className="lift-canvas" ref={canvasRef} />
      )}
      <div className="lift-shade" />
      <div className="lift-text">
        <div className="lift-name-clip" ref={clipRef} style={{ paddingBottom: nameSize * 0.08 }}>
          <h1 className="lift-name" ref={nameRef} key={shownFloor} style={{ fontSize: nameSize * nameScale, animationDelay: `${textDelay}s` }}>{shown.name}</h1>
        </div>
        <div className="lift-caption-clip">
          <div className="lift-caption" key={shownFloor} style={{ animationDelay: `${textDelay + 0.15}s` }}>{shown.caption}</div>
        </div>
      </div>
      <div className="lift-panel">
        {floors.map((floor, index) => {
          const lit = index === litFloor;
          return (
            <button type="button" className={`lift-button${lit ? " is-current" : ""}`} key={floor.name} aria-label={`Go to ${floor.name}`}
              onClick={() => engineRef.current?.goTo(index)} onMouseDown={press(0.92)} onMouseUp={press(1)} onMouseLeave={press(1)}>
              {floor.button}
              {lit && !webglFailed && <ProgressRing progress={progress} buttonSize={buttonSize} />}
            </button>
          );
        }).reverse()}
      </div>
    </div>
  );
}
