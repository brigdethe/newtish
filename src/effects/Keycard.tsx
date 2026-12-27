import { useEffect, useRef, type CSSProperties } from "react";
import { useElementSize } from "../lib/hooks";
import { clamp } from "../lib/math";
import { fullPhoto } from "../lib/photo";
import "./Keycard.css";

interface KeycardProps {
  image: string;
  brand: string;
  room: string;
  guest: string;
  stay: string;
}

const MAX_CARD_WIDTH = 420;

/** Hotel key card in 3D: spins in on scroll, floats, tilts to the pointer and flips over while hovered. */
export function Keycard({ image, brand, room, guest, stay }: KeycardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const { w: rootWidth } = useElementSize(rootRef, { w: 640, h: 0 });
  const cardWidth = Math.min(MAX_CARD_WIDTH, rootWidth * 0.78);

  useEffect(() => {
    const root = rootRef.current;
    const card = cardRef.current;
    const sheen = sheenRef.current;
    if (!root || !card || !sheen) return;

    // Targets are set by events; the current values ease towards them every frame.
    const pointer = { x: 0, y: 0 };
    let flipTarget = 0;
    const tilt = { x: 0, y: 0 };
    let flip = 0;
    let spin = 1; // 1 = still below the fold, 0 = arrived

    const onMove = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      pointer.x = clamp((event.clientX - rect.left) / rect.width - 0.5, -0.6, 0.6);
      pointer.y = clamp((event.clientY - rect.top) / rect.height - 0.5, -0.6, 0.6);
    };
    const onEnter = () => { flipTarget = 1; };
    const onLeave = () => {
      flipTarget = 0;
      pointer.x = 0;
      pointer.y = 0;
    };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);

    const start = performance.now();
    let frame = 0;
    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      const viewport = window.innerHeight;
      const arrived = clamp((viewport - root.getBoundingClientRect().top) / (viewport * 0.85), 0, 1);
      spin += (1 - arrived - spin) * 0.08;
      tilt.x += (pointer.x - tilt.x) * 0.08;
      tilt.y += (pointer.y - tilt.y) * 0.08;
      flip += (flipTarget - flip) * 0.07;

      const time = (now - start) / 1000;
      const y = Math.sin(time * 0.9) * 6 - spin * 160;
      const rotateX = -tilt.y * 20 + spin * 30 + Math.sin(time * 0.7) * 2;
      const rotateY = tilt.x * 26 + flip * 180 + spin * 340;
      const rotateZ = -8 + spin * -24 + Math.sin(time * 0.5) * 1.5;
      card.style.transform = `translateY(${y}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`;

      const turn = (rotateY % 360) / 360;
      sheen.style.backgroundPosition = `${50 + tilt.x * 120 + turn * 80}% ${50 + tilt.y * 120}%`;
    };
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div className="keycard" ref={rootRef} style={{ "--keycard-width": `${cardWidth}px` } as CSSProperties}>
      <div className="keycard-card" ref={cardRef}>
        <div className="keycard-face keycard-front">
          <img className="keycard-photo" src={fullPhoto(image)} alt="" />
          <div className="keycard-shade" />
          <div className="keycard-brand">{brand}</div>
          <div className="keycard-room">{room}</div>
          <div className="keycard-sheen" ref={sheenRef} />
        </div>
        <div className="keycard-face keycard-back">
          <div className="keycard-stripe" />
          <div className="keycard-details">
            <div className="keycard-label">Guest</div>
            <div className="keycard-guest">{guest}</div>
            <div className="keycard-stay">{stay}</div>
          </div>
          <div className="keycard-back-brand">{brand}</div>
        </div>
      </div>
    </div>
  );
}
