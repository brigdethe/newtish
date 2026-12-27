import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Note } from "../content/site";
import { useElementSize } from "../lib/hooks";
import { LocationText } from "../components/LocationText";
import "./Guestbook.css";

const SECONDS_PER_NOTE = 7;
const COMPACT_BELOW = 700;
const WORD_STAGGER = 0.03;

const delay = (seconds: number): CSSProperties => ({ animationDelay: `${seconds}s` });

/** Rotating guest quotes: words blur in one by one, then the signature is written. */
export function Guestbook({ notes }: { notes: Note[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { w: width } = useElementSize(rootRef, { w: 1100, h: 0 });
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setSeen(true);
    }, { threshold: 0.3 });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!seen || notes.length < 2) return;
    const timer = setTimeout(() => setActive((active + 1) % notes.length), SECONDS_PER_NOTE * 1000);
    return () => clearTimeout(timer);
  }, [active, seen, notes.length]);

  const note = notes[active];
  if (!note) return null;

  const words = note.quote.split(" ");

  return (
    <div className={`guestbook ${seen ? "guestbook-playing" : "guestbook-waiting"}${width < COMPACT_BELOW ? " guestbook-compact" : ""}`} ref={rootRef}>
      {/* The keys remount the text, which restarts its animation. */}
      <div className="guestbook-quote" key={`quote-${active}`}>
        <span className="guestbook-mark">“</span>
        {words.map((word, i) => (
          <span className="guestbook-word" key={i} style={delay(WORD_STAGGER * i)}>
            {i < words.length - 1 ? `${word} ` : word}
          </span>
        ))}
        <span className="guestbook-mark">”</span>
      </div>
      <div className="guestbook-signoff">
        <div className="guestbook-signature-line">
          <div className="guestbook-signature" key={`signature-${active}`} style={delay(0.25 + WORD_STAGGER * words.length)}>
            {note.name}
          </div>
        </div>
        <div className="guestbook-stay"><LocationText>{note.stay}</LocationText></div>
      </div>
      {notes.length > 1 && (
        <div className="guestbook-dots">
          {notes.map((n, i) => (
            <button className={`guestbook-dot${i === active ? " guestbook-dot-active" : ""}`} key={n.quote} type="button"
              aria-label={`Note ${i + 1}`} onClick={() => setActive(i)} />
          ))}
        </div>
      )}
    </div>
  );
}
