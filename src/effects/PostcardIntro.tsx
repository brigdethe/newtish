import { useEffect, useLayoutEffect, useState, type CSSProperties } from "react";
import { fullPhoto } from "../lib/photo";
import "./PostcardIntro.css";

/** waiting → cards drop in → last card fills the screen → overlay fades → removed */
type Phase = "waiting" | "dealt" | "opening" | "leaving" | "done";

// Seconds. The CSS transitions use the same lengths.
const STAGGER = 0.15;
const DROP = 0.95;
const HOLD = 0.35;
const EXPAND = 1.15;
const FADE = 0.45;
/** Start anyway if the photos are slow to arrive. */
const MAX_WAIT_MS = 1400;

/** Where each card lands: x in card widths, y in card heights, rotation in degrees. */
const LANDINGS = [
  { x: -0.42, y: 0.06, turn: -11 },
  { x: 0.38, y: -0.1, turn: 9 },
  { x: -0.16, y: -0.16, turn: -5 },
  { x: 0.26, y: 0.14, turn: 14 },
  { x: -0.3, y: 0.2, turn: 7 },
  { x: 0.12, y: -0.04, turn: -8 },
  { x: -0.06, y: 0.1, turn: 4 },
];
const CENTRED = { x: 0, y: 0, turn: 0 };

const readViewport = () => ({ w: window.innerWidth, h: window.innerHeight });

export function PostcardIntro({ images, brand }: { images: string[]; brand: string }) {
  const [phase, setPhase] = useState<Phase>("waiting");
  const [viewport, setViewport] = useState({ w: 1440, h: 900 });

  useLayoutEffect(() => {
    const onResize = () => setViewport(readViewport());
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    window.scrollTo(0, 0);

    const timers: number[] = [];
    const after = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));

    let started = false;
    let disposed = false;
    const start = () => {
      if (started || disposed) return;
      started = true;
      const openAt = (images.length - 1) * STAGGER + DROP + HOLD;
      after(60, () => setPhase("dealt"));
      after(openAt * 1000, () => setPhase("opening"));
      after((openAt + EXPAND) * 1000, () => setPhase("leaving"));
      after((openAt + EXPAND + FADE) * 1000, () => {
        setPhase("done");
        root.style.overflow = previousOverflow;
      });
    };

    let pending = images.length;
    for (const src of images) {
      const image = new Image();
      image.onload = image.onerror = () => { if (--pending <= 0) start(); };
      image.src = fullPhoto(src);
    }
    after(MAX_WAIT_MS, start);

    return () => {
      disposed = true;
      timers.forEach((id) => window.clearTimeout(id));
      root.style.overflow = previousOverflow;
    };
  }, [images]);

  if (phase === "done") return null;

  const { w, h } = viewport;
  const compact = w < 700;
  const cardWidth = Math.min(compact ? w * 0.42 : w * 0.16, 256);
  const cardHeight = cardWidth * 1.25;
  const pileCentre = h * (compact ? 0.44 : 0.42);
  const dealt = phase !== "waiting";
  const leaving = phase === "leaving";
  const opening = phase === "opening" || leaving;

  const cardStyle = (index: number, isLast: boolean): CSSProperties => {
    if (isLast && opening) return { left: 0, top: 0, width: w, height: h, padding: 0, transform: "none" };
    const { x, y, turn } = isLast ? CENTRED : LANDINGS[index % LANDINGS.length];
    const landed = `translate(${x * cardWidth}px, ${y * cardHeight}px) rotate(${turn}deg)`;
    const below = `translate(${x * cardWidth * 2.2}px, ${h * 0.75 + cardHeight}px) rotate(${turn * 3 + (index % 2 ? 24 : -24)}deg)`;
    return {
      left: w / 2 - cardWidth / 2,
      top: pileCentre - cardHeight / 2,
      width: cardWidth,
      height: cardHeight,
      padding: Math.max(3, cardWidth * 0.018),
      transform: dealt ? landed : below,
      transitionDelay: opening ? undefined : `${index * STAGGER}s, 0s`,
    };
  };

  const state = [dealt && "is-dealt", opening && "is-opening", leaving && "is-leaving"].filter(Boolean).join(" ");
  return (
    <div className={`postcard-intro ${state}`} aria-hidden>
      <div className="postcard-intro-brand">{brand}</div>
      {images.map((src, index) => {
        const isLast = index === images.length - 1;
        return (
          <div className={`postcard-intro-card${isLast ? " is-last" : ""}`} style={{ ...cardStyle(index, isLast), zIndex: index + 1 }} key={src}>
            <div className="postcard-intro-photo" style={{ backgroundImage: `url("${fullPhoto(src)}")` }} />
          </div>
        );
      })}
    </div>
  );
}

