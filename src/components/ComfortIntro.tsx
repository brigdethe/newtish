import { useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { media } from "../content/media";
import { Button } from "./Button";
import { LocationText } from "./LocationText";
import "./ComfortIntro.css";

const statement = "From restful nights to warm welcomes, every stay is made of little comforts, quiet moments and a place to feel at home.";

const lines: (string | { image: string })[][] = [
  ["From restful", { image: media.tishaMasterRoom }, "nights"],
  ["to warm", { image: media.tishaReception }, "welcomes,"],
  ["every stay is"],
  ["made of", { image: media.tishaJuniorRoom }, "little"],
  ["comforts,", { image: media.tishaChandelier }, "quiet"],
  ["moments and", { image: media.liftLobby }, "a place"],
  ["to feel at home."],
];

/** A quieter alternative to the shutters, with Tisha photography woven into the copy. */
export function ComfortIntro({ children }: { children?: ReactNode }) {
  const section = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const reveals = new Map<Element, gsap.core.Timeline>();
      // Every reveal is built up front and paused, so its text is already hidden before it
      // scrolls into view. Hiding it on arrival made each line show, vanish, then animate.
      const context = gsap.context(() => {
        section.current?.querySelectorAll(".comfort-intro-line").forEach((line) => {
          const words = line.querySelectorAll(".comfort-intro-word-inner");
          const photo = line.querySelector(".comfort-intro-photo");
          const image = photo?.querySelector("img");
          const reveal = gsap.timeline({ paused: true });
          reveal.fromTo(words, { yPercent: 115, opacity: 0 }, {
            yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.065,
            ease: "power3.out", clearProps: "transform,opacity", immediateRender: true,
          });
          if (photo && image) {
            reveal.fromTo(photo, { clipPath: "inset(0 100% 0 0 round 4px)" }, {
              clipPath: "inset(0 0% 0 0 round 4px)", duration: 1,
              ease: "power3.inOut", clearProps: "clipPath", immediateRender: true,
            }, 0);
            reveal.fromTo(image, { scale: 1.15 }, {
              scale: 1, duration: 1.2, ease: "power2.out", clearProps: "transform", immediateRender: true,
            }, 0);
          }
          reveals.set(line, reveal);
        });
        section.current?.querySelectorAll(".comfort-intro-footer").forEach((footer) => {
          reveals.set(footer, gsap.timeline({ paused: true }).fromTo(footer, { y: 24, opacity: 0 }, {
            y: 0, opacity: 1, duration: 0.85, ease: "power3.out",
            clearProps: "transform,opacity", immediateRender: true,
          }));
        });
      }, section);
      // Observe the actual layout, including after fonts load. Entering the viewport
      // plays the complete reveal once; it never reverses.
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          reveals.get(entry.target)?.play();
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
      reveals.forEach((_, element) => observer.observe(element));
      return () => {
        observer.disconnect();
        context.revert();
      };
    });
    return () => motion.revert();
  }, []);

  return (
    <section className={`comfort-intro${children ? " comfort-intro-with-door" : ""}`} ref={section} aria-labelledby="comfort-intro-title">
      <div className="comfort-intro-wrap">
        <h2 className="comfort-intro-title" id="comfort-intro-title" aria-label={statement}>
          {lines.map((line, index) => (
            <span className="comfort-intro-line" key={index} aria-hidden="true">
              {line.map((part, partIndex) => typeof part === "string"
                ? part.split(" ").map((word, wordIndex) => (
                  <span className="comfort-intro-word" key={`${partIndex}-${wordIndex}`}>
                    <span className="comfort-intro-word-inner">{word}</span>{" "}
                  </span>
                ))
                : <span className="comfort-intro-photo" key={partIndex}>
                  <img src={part.image} alt="" width="480" height="192" loading="lazy" decoding="async" />
                </span>)}
            </span>
          ))}
        </h2>
        <div className="comfort-intro-footer">
          <p className="comfort-intro-description">
            Settle into Tisha Hotel in <LocationText>Asuaba, next to Adeiso</LocationText>. A comfortable room,
            air conditioning, free WiFi and someone at reception, day and night.
            Whether you’re here for work or a little time away, make yourself at home.
          </p>
          <Button to="/book" variant="book">Book a room</Button>
        </div>
      </div>
      {children}
    </section>
  );
}
