import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import type { ShutterWindow } from "../content/experiences";
import { useElementSize } from "../lib/hooks";
import { clamp, easeInOutCubic, easeOutCubic } from "../lib/math";
import { fullPhoto } from "../lib/photo";
import "./Shutters.css";

type Side = "left" | "right";
const MAX_COLUMNS = 3;
/** Four slatted leaves: the outer pair hang on the wall, the inner pair fold back onto them. */
const LEAVES = 4;
/** How far each leaf turns when fully open, in degrees. */
const OUTER_ANGLE = 172;
const INNER_ANGLE = 166;

/** Columns, gaps and window sizes for a given section width. */
function layoutFor(width: number) {
  const phone = width < 700;
  const columns = phone ? 1 : width < 1000 ? Math.min(2, MAX_COLUMNS) : MAX_COLUMNS;
  const windowWidth = Math.max(150, (width - 22 * (columns - 1) - 56) / (columns + (columns - 1) / 2 + 0.5));
  const columnGap = windowWidth / 2 + 22;
  const sidePadding = Math.max(windowWidth / 4 + 28, (width - columns * windowWidth - (columns - 1) * columnGap) / 2);
  const frame = phone ? 8 : 12;
  return {
    columns, windowWidth, columnGap, sidePadding, frame,
    windowHeight: windowWidth * 1.5,
    captionSpace: phone ? 40 : 54,
    rowGap: Math.max(36, columnGap * 0.45),
    leafWidth: (windowWidth - frame * 2) / LEAVES,
    captionMargin: phone ? 18 : 24,
    captionSize: phone ? 18 : 22,
  };
}

/** Painted timber slats are drawn in CSS, so decorative shutters never load an unrelated photograph. */
function LeafFace({ back = false }: { back?: boolean }) {
  return (
    <div className={`shutters-face ${back ? "shutters-face-back" : "shutters-face-front"}`}>
      <div className="shutters-slats" />
      <div className="shutters-shade" />
    </div>
  );
}

/** One shutter: an outer leaf hinged on the frame with an inner leaf hinged on its far edge. */
function Shutter({ side }: { side: Side }) {
  return (
    <div className={`shutters-shutter shutters-shutter-${side}`} aria-hidden>
      <div className="shutters-outer">
        <LeafFace />
        <LeafFace back />
        <div className="shutters-inner">
          <LeafFace />
          <LeafFace back />
          <div className="shutters-edge" />
        </div>
      </div>
    </div>
  );
}

/** The elements of one window that move, looked up once so each frame only writes styles. */
function movingParts(root: HTMLElement) {
  const find = (selector: string) => root.querySelector<HTMLElement>(selector);
  const shades = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
  return {
    opening: find(".shutters-opening"),
    photo: find(".shutters-photo"),
    dark: find(".shutters-dark"),
    caption: find(".shutters-caption"),
    shutters: ([["left", -1], ["right", 1]] as const).map(([side, direction]) => {
      const shutter = `.shutters-shutter-${side}`;
      return {
        direction,
        outer: find(`${shutter} .shutters-outer`),
        inner: find(`${shutter} .shutters-inner`),
        outerShades: shades(`${shutter} .shutters-outer > .shutters-face > .shutters-shade`),
        innerShades: shades(`${shutter} .shutters-inner > .shutters-face > .shutters-shade`),
      };
    }),
  };
}

const cosine = (degrees: number) => Math.abs(Math.cos((degrees * Math.PI) / 180));

/** A wall of windows whose shutters fold open as they scroll into view, or when pressed. */
export function Shutters({ windows }: { windows: ShutterWindow[] }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const windowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hovered = useRef(-1);
  /** 0 or 1 once a window has been pressed; until then it follows the scroll. */
  const pressed = useRef<(0 | 1 | undefined)[]>([]);
  /** Eased state of each window: how open it is, and how hovered. */
  const motion = useRef<{ open: number; hover: number }[]>([]);

  const { w: width } = useElementSize(sectionRef);
  const layout = layoutFor(width);

  useEffect(() => {
    const states = windows.map(() => ({ open: 0, hover: 0 }));
    motion.current = states;
    const parts = windows.map((_, i) => { const root = windowRefs.current[i]; return root ? movingParts(root) : null; });
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const viewport = window.innerHeight;
      const seconds = (now - start) / 1000;
      parts.forEach((part, i) => {
        if (!part?.opening) return;
        const rect = part.opening.getBoundingClientRect();
        if (rect.bottom < -300 || rect.top > viewport + 300) return;

        const state = states[i];
        const choice = pressed.current[i];
        const scrolled = clamp((viewport * 0.92 - rect.top) / (viewport * 0.6), 0, 1);
        state.open += ((choice ?? scrolled) - state.open) * (choice === undefined ? 0.06 : 0.045);
        state.hover += ((hovered.current === i ? 1 : 0) - state.hover) * 0.05;

        const sway = state.hover * (6 + Math.sin(seconds * 2.1 + i) * 4);
        const outerAngle = OUTER_ANGLE * easeInOutCubic(clamp(state.open / 0.85, 0, 1)) - sway;
        const innerAngle = INNER_ANGLE * easeOutCubic(clamp((state.open - 0.12) / 0.88, 0, 1)) - sway * 0.6;
        const outerShade = String((1 - cosine(outerAngle)) * 0.55);
        const innerShade = String((1 - cosine(outerAngle - innerAngle)) * 0.55);
        for (const { direction, outer, inner, outerShades, innerShades } of part.shutters) {
          if (outer) outer.style.transform = `rotateY(${direction * outerAngle}deg)`;
          if (inner) inner.style.transform = `rotateY(${-direction * innerAngle}deg)`;
          for (const shade of outerShades) shade.style.opacity = outerShade;
          for (const shade of innerShades) shade.style.opacity = innerShade;
        }

        if (part.photo) {
          const shift = (rect.top + rect.height / 2 - viewport / 2) * -0.06;
          part.photo.style.transform = `translate3d(0, ${shift}px, 0) scale(${1.16 - 0.08 * state.open})`;
        }
        if (part.dark) part.dark.style.opacity = String(0.62 * (1 - easeInOutCubic(state.open)));
        if (part.caption) {
          const shown = clamp((state.open - 0.55) / 0.45, 0, 1);
          part.caption.style.opacity = String(shown);
          part.caption.style.transform = `translate3d(0, ${(1 - shown) * 14}px, 0)`;
        }
      });
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [windows]);

  const toggle = (i: number) => { pressed.current[i] = (motion.current[i]?.open ?? 0) > 0.5 ? 0 : 1; };
  const onKeyDown = (event: KeyboardEvent, i: number) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    toggle(i);
  };

  const { columns, windowWidth, windowHeight, columnGap, rowGap, sidePadding, captionSpace, frame, leafWidth } = layout;
  const sectionStyle = {
    "--shutters-frame": `${frame}px`,
    "--shutters-leaf": `${leafWidth}px`,
    "--shutters-caption-margin": `${layout.captionMargin}px`,
    "--shutters-caption-size": `${layout.captionSize}px`,
    padding: `${Math.max(64, sidePadding * 0.8)}px ${sidePadding}px ${Math.max(80, sidePadding)}px`,
  } as CSSProperties;

  return (
    <div className="shutters" ref={sectionRef} style={sectionStyle}>
      <div className="shutters-grid" style={{
        gridTemplateColumns: `repeat(${columns}, ${windowWidth}px)`,
        gridAutoRows: windowHeight + captionSpace,
        columnGap, rowGap,
      }}>
        {windows.map(({ title, image, alt, tall, objectPosition, objectFit }, i) => {
          const spansTwo = Boolean(tall) && columns > 1;
          const height = spansTwo ? windowHeight * 2 + rowGap + captionSpace : windowHeight;
          return (
            <div className="shutters-window" key={i} role="button" tabIndex={0} aria-label={`Open or close the window: ${title}`}
              ref={(el) => { windowRefs.current[i] = el; }}
              style={{ gridRow: spansTwo ? "span 2" : undefined }}
              onMouseEnter={() => { hovered.current = i; }}
              onMouseLeave={() => { hovered.current = -1; }}
              onClick={() => toggle(i)}
              onKeyDown={(event) => onKeyDown(event, i)}>
              <div className="shutters-opening" style={{ height }}>
                <div className="shutters-stone" />
                <div className="shutters-view">
                  <img className="shutters-photo" src={fullPhoto(image)} alt={alt} loading="lazy"
                    style={{ objectPosition, objectFit, transformOrigin: objectPosition, backgroundColor: objectFit === "contain" ? "#1f552b" : undefined }} />
                  <div className="shutters-dark" />
                  <div className="shutters-shadow-top" />
                  <div className="shutters-shadow-side" />
                </div>
                <div className="shutters-sill" />
                <Shutter side="left" />
                <Shutter side="right" />
              </div>
              <div className="shutters-caption">{title}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
