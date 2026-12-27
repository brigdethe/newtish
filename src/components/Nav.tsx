import { motion } from "motion/react";
import { StayPicker } from "./StayPicker";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { menuDetails, site } from "../content/site";
import { media } from "../content/media";
import { LocationText } from "./LocationText";
import "./Nav.css";

const MotionButton = motion.button;

const mobileLinks = [{ label: "Home", to: "/" }, ...site.nav, { label: "Families and teams", to: "/groups" }];
const menuPhotos = [
  { image: media.liftLobby, alt: "Tisha Hotel", to: "/" },
  { image: media.tishaMasterRoom, alt: "Master Room", to: "/rooms/master-room" },
  { image: media.tishaJuniorRoom, alt: "Junior Suite", to: "/rooms/junior-suite" },
  { image: media.tishaStandardRoomFront, alt: "Standard Room", to: "/rooms/standard-room" },
  { image: media.tishaNight, alt: "Tisha Hotel at night", to: "/experiences" },
];

/** The mobile pill keeps its width and top edge while its lower section expands. */
export function Nav() {
  const [expanded, setExpanded] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const bookRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const brandRef = useRef<HTMLAnchorElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const carouselPauseUntil = useRef(0);
  const [photosPaused, setPhotosPaused] = useState(false);
  const { key } = useLocation();

  useEffect(() => { setExpanded(false); setBookingOpen(false); }, [key]);
  useEffect(() => {
    if (!expanded || photosPaused) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;
    let position = carouselRef.current?.scrollLeft ?? 0;
    const glide = (now: number) => {
      frame = window.requestAnimationFrame(glide);
      const elapsed = previous ? Math.min(now - previous, 50) : 0;
      previous = now;
      const carousel = carouselRef.current;
      if (!carousel) return;
      if (reducedMotion.matches || document.hidden || carousel.matches(":hover, :focus-within") || Date.now() < carouselPauseUntil.current) {
        position = carousel.scrollLeft;
        return;
      }
      const cards = carousel.querySelectorAll<HTMLElement>(".nav-photo-card");
      const first = cards[0], repeat = cards[menuPhotos.length];
      if (!first || !repeat) return;
      const loopWidth = repeat.offsetLeft - first.offsetLeft;
      if (loopWidth <= 0 || carousel.scrollWidth <= carousel.clientWidth) return;
      // Keep fractional pixels between frames, then wrap to the identical second copy.
      position = (position + elapsed * 0.028) % loopWidth;
      carousel.scrollLeft = position;
    };
    frame = window.requestAnimationFrame(glide);
    return () => window.cancelAnimationFrame(frame);
  }, [expanded, photosPaused]);
  useEffect(() => {
    if (!expanded && !bookingOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !panelRef.current?.contains(event.target)) { setExpanded(false); setBookingOpen(false); }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setExpanded(false);
        setBookingOpen(false);
        (bookingOpen ? bookRef.current : toggleRef.current)?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 810px)");
    const onDesktop = () => {
      if (desktop.matches) { setExpanded(false); brandRef.current?.focus(); }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onDesktop);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onDesktop);
    };
  }, [expanded, bookingOpen]);

  return (
    <nav className="nav" aria-label="Main navigation" onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) { setExpanded(false); setBookingOpen(false); }
    }}>
      <div className={`nav-pill${expanded ? " is-expanded" : ""}${bookingOpen ? " is-booking" : ""}`} ref={panelRef}>
        <div className="nav-row">
          <Link to="/" className="nav-brand t-title" ref={brandRef}>{site.name}</Link>
          {site.nav.map((link) => <Link to={link.to} className="nav-link t-nav" key={link.to}>{link.label}</Link>)}
          <MotionButton ref={bookRef} type="button" className="nav-book t-button" aria-expanded={bookingOpen} aria-controls="nav-stay-picker" onClick={() => { setExpanded(false); setBookingOpen((open) => !open); }}>
            Book a room
          </MotionButton>
          <button className="nav-chevron" type="button" ref={toggleRef}
            aria-label={expanded ? "Collapse navigation" : "Expand navigation"}
            aria-expanded={expanded} aria-controls="mobile-nav-links" onClick={() => { setBookingOpen(false); setExpanded((open) => !open); }}>
            <span>Menu</span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        {bookingOpen && <div className="nav-booking-panel" id="nav-stay-picker"><StayPicker /></div>}
        <div className="nav-extension" id="mobile-nav-links" inert={!expanded} aria-hidden={!expanded}>
          {mobileLinks.map((link) => (
            <NavLink className="nav-extension-link" to={link.to} key={link.to} end={link.to === "/"}
              onClick={() => { setExpanded(false); (bookingOpen ? bookRef.current : toggleRef.current)?.focus(); }}>
              {link.label}
            </NavLink>
          ))}
          <dl className="nav-details">
            {menuDetails.map(({ label, lines }) => (
              <div key={label}>
                <dt>{label}</dt>
                {lines.map((line) => <dd key={line}><LocationText hidden={!expanded}>{line}</LocationText></dd>)}
              </div>
            ))}
          </dl>
          <button className="nav-photo-pause" type="button" aria-pressed={photosPaused} onClick={() => setPhotosPaused((paused) => !paused)}>
            {photosPaused ? "Play photos" : "Pause photos"}
          </button>
          <div className="nav-photo-carousel" ref={carouselRef} role="region" aria-label="Explore Tisha photos" tabIndex={expanded ? 0 : -1}
            onPointerDown={() => { carouselPauseUntil.current = Date.now() + 6000; }} onWheel={() => { carouselPauseUntil.current = Date.now() + 6000; }}>
            {[...menuPhotos, ...menuPhotos].map((photo, index) => (
              <Link className="nav-photo-card" to={photo.to} key={`${photo.alt}-${index}`} aria-hidden={index >= menuPhotos.length || undefined} tabIndex={index >= menuPhotos.length ? -1 : undefined} onClick={() => setExpanded(false)}>
                <img src={photo.image} alt={photo.alt} loading="lazy" decoding="async" width="280" height="190" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}


