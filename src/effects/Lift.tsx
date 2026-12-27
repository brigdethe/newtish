import { useEffect, useLayoutEffect, useRef, useState, type RefObject, type TouchEvent } from "react";
import { gsap } from "gsap";
import { LocationText } from "../components/LocationText";
import type { Floor } from "../content/site";
import { useElementSize } from "../lib/hooks";
import { clamp } from "../lib/math";
import { createProgram, fitCanvas, loadTexture, uniforms } from "../lib/webgl";
import "./Lift.css";

const SECONDS_PER_FLOOR = 8;
const NAME_SIZE = 200;

const TRANSITION_SECONDS = 1.35;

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
uniform float arrived;
uniform float direction, reducedMotion;
vec2 cover(vec2 uv, vec2 photo) {
  float screenRatio = resolution.x / resolution.y;
  float photoRatio = photo.x / max(photo.y, 1.0);
  vec2 s = screenRatio > photoRatio ? vec2(1.0, photoRatio / screenRatio) : vec2(screenRatio / photoRatio, 1.0);
  vec2 c = (uv - 0.5) * s + 0.5;
  return vec2(c.x, 1.0 - c.y);
}
void main() {
  float drift = 0.025 * (1.0 - reducedMotion);
  vec3 current = texture2D(fromPhoto, cover(vUv + vec2(arrived * drift * direction, 0.0), fromSize)).rgb;
  vec3 next = texture2D(toPhoto, cover(vUv - vec2((1.0 - arrived) * drift * direction, 0.0), toSize)).rgb;
  float x = direction > 0.0 ? vUv.x : 1.0 - vUv.x;
  float edge = mix(-0.2, 1.2, arrived);
  float reveal = 1.0 - smoothstep(edge - 0.15, edge + 0.15, x);
  gl_FragColor = vec4(mix(current, next, mix(reveal, arrived, reducedMotion)), 1.0);
}`;
const UNIFORMS = ["toPhoto", "fromSize", "toSize", "resolution", "arrived", "direction", "reducedMotion"] as const;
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
  /** A ride has begun: light up its button. */
  onDepart: (floor: number) => void;
  /** Half way there: swap the name and caption. */
  onPass: (floor: number) => void;
}

/** Draws the lift and runs its rides. Returns null when WebGL is unavailable. */
function startLift(canvas: HTMLCanvasElement, options: EngineOptions): LiftEngine | null {
  const { photos, introDelay, onDepart, onPass } = options;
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
  const textures = photos.map((src) => loadTexture(gl, src, [40, 40, 44]));

  const openingStart = performance.now() + 450 + introDelay * 1000;
  let opening = true;
  let ride: { to: number } | null = null;
  const transition = { value: 0 };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let transitionTween: gsap.core.Tween | undefined;
  let direction = 1;
  let floor = 0;
  let passedFloor = 0;
  let restedAt = 0;
  let arrived = 0;

  const goTo = (target: number) => {
    const to = ((target % photos.length) + photos.length) % photos.length;
    if (ride || to === floor) return;
    direction = to > floor ? 1 : -1;
    ride = { to };
    transition.value = 0;
    transitionTween = gsap.to(transition, { value: 1, duration: reducedMotion.matches ? 0.35 : TRANSITION_SECONDS, ease: "power3.inOut" });
    onDepart(to);
  };

  const updateRide = (now: number) => {
    if (!ride) return;
    arrived = clamp(transition.value, 0, 1);
    if (arrived >= 0.5 && passedFloor !== ride.to) {
      passedFloor = ride.to;
      onPass(ride.to);
    }
    if (arrived >= 1) {
      floor = ride.to;
      arrived = 0;
      ride = null;
      restedAt = now;
    }
  };
  const nav = document.querySelector(".nav");
  let previousFrame = performance.now();
  let frame = 0;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    fitCanvas(canvas);
    const elapsed = now - previousFrame;
    previousFrame = now;
    const navBusy = nav?.matches(":hover, :focus-within") || !!nav?.querySelector('[aria-expanded="true"]');
    if (!ride && !opening && (navBusy || document.hidden)) restedAt += elapsed;

    if (opening && now >= openingStart) { opening = false; restedAt = now; }
    updateRide(now);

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
    gl.uniform1f(u.direction, direction);
    gl.uniform1f(u.reducedMotion, reducedMotion.matches ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (!ride && !opening && !navBusy && !document.hidden && photos.length > 1) {
      if (now - restedAt >= SECONDS_PER_FLOOR * 1000) goTo(floor + 1);
    }
  };
  frame = requestAnimationFrame(draw);

  return {
    goTo,
    step: (by) => goTo(floor + by),
    dispose: () => {
      transitionTween?.kill();
      cancelAnimationFrame(frame);
      textures.forEach((t) => gl.deleteTexture(t.tex));
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
    },
  };
}

/** Shrinks the name until its widest line fits. */
function useFittedScale(clip: RefObject<HTMLElement | null>, text: RefObject<HTMLElement | null>, size: number, deps: readonly unknown[]) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => {
      if (!clip.current || !text.current) return;
      // The name is as wide as its own text, so its width per pixel of font size holds at any scale.
      const widthPerPixel = text.current.offsetWidth / parseFloat(getComputedStyle(text.current).fontSize);
      setScale(Math.min(1, Math.max(0.3, clip.current.clientWidth / (widthPerPixel * size))));
    };
    fit();
    // Measure again once the web font has replaced the fallback.
    let current = true;
    document.fonts.ready.then(() => { if (current) fit(); });
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refit only when the text or its room changes
  }, [size, ...deps]);
  return scale;
}

export function Lift({ floors, introDelay = 0 }: { floors: Floor[]; introDelay?: number }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<LiftEngine | null>(null);
  const touchStartY = useRef<number | null>(null);

  const [litFloor, setLitFloor] = useState(0);
  const [shownFloor, setShownFloor] = useState(0);
  const [hasRidden, setHasRidden] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const { w, h } = useElementSize(rootRef);

  const compact = w < 760;
  // On phones each word gets its own line, so the name can be big. Short screens keep it clear of the floor dots.
  const nameSize = compact ? Math.max(52, Math.min(w * 0.2, h * 0.11)) : Math.min(NAME_SIZE, w * 0.16);
  const nameScale = useFittedScale(clipRef, nameRef, nameSize, [shownFloor, w]);

  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = startLift(canvasRef.current, {
      photos: floors.map((f) => f.image),
      introDelay,
      onDepart: setLitFloor,
      onPass: (floor) => { setHasRidden(true); setShownFloor(floor); },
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
      if (event.target instanceof Element && event.target.closest(".nav, input, textarea, select, [contenteditable]")) return;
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
  useLayoutEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const letters = nameRef.current?.querySelectorAll(".lift-letter");
    if (!letters?.length) return;
    const timeline = gsap.timeline({ delay: textDelay });
    timeline.fromTo(letters,
      { opacity: 0, yPercent: reduced ? 0 : 110, rotation: reduced ? 0 : 5 },
      { opacity: 1, yPercent: 0, rotation: 0, duration: reduced ? 0.2 : 0.85, stagger: reduced ? 0 : 0.04, ease: "power3.out" }, 0);
    timeline.fromTo(captionRef.current,
      { opacity: 0, y: reduced ? 0 : 18 },
      { opacity: 0.92, y: 0, duration: reduced ? 0.2 : 0.8, ease: "power3.out" }, reduced ? 0 : 0.3);
    return () => { timeline.kill(); };
  }, [shownFloor, textDelay]);
  const press = (scale: number) => (event: { currentTarget: HTMLElement }) => { event.currentTarget.style.transform = `scale(${scale})`; };

  return (
    <div className={`lift${compact ? " is-compact" : ""}${webglFailed ? " is-static" : ""}`} ref={rootRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {webglFailed ? (
        <div className="lift-still">
          <img src={floors[0].image} alt="" />


        </div>
      ) : (
        <canvas className="lift-canvas" ref={canvasRef} />
      )}
      <div className="lift-shade" />
      <div className="lift-text">
        <div className="lift-name-clip" ref={clipRef} style={{ paddingBottom: nameSize * 0.08 }}>
          <h1 className="lift-name" ref={nameRef} key={shownFloor} aria-label={shown.name} style={{ fontSize: nameSize * nameScale }}>
            {shown.name.split(" ").map((word, wordIndex) => (
              <span className="lift-word" aria-hidden="true" key={wordIndex}>
                {Array.from(word).map((letter, index) => <span className="lift-letter" key={index}>{letter}</span>)}
              </span>
            ))}
          </h1>
        </div>
        <div className="lift-caption-clip">
          <div className="lift-caption" ref={captionRef} key={shownFloor}><LocationText>{shown.caption}</LocationText></div>
        </div>
      </div>
      <div className="lift-panel">
        {floors.map((floor, index) => {
          const lit = index === litFloor;
          return (
            <button type="button" className={`lift-button${lit ? " is-current" : ""}`} key={floor.name} aria-label={`Go to ${floor.name}`} aria-current={lit}
              onClick={() => engineRef.current?.goTo(index)} onMouseDown={press(0.92)} onMouseUp={press(1)} onMouseLeave={press(1)} />
          );
        }).reverse()}
      </div>
    </div>
  );
}
