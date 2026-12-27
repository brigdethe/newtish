import { Button } from "./Button";
import { Reveal } from "./Reveal";
import "./BookingCta.css";

/** Closing invitation to book, for pages that would otherwise end without a next step. */
export function BookingCta() {
  return (
    <section className="booking-cta">
      <Reveal className="booking-cta-title" amount={0.2}><h2 className="t-h2">Shall we keep a room for you?</h2></Reveal>
      <Button to="/book" variant="book">Book a room</Button>
    </section>
  );
}
