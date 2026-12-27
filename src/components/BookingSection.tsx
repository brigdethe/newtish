import { useState, type FormEvent } from "react";
import { media } from "../content/media";
import { roomTypes } from "../content/rooms";
import { site } from "../content/site";
import { Keycard } from "../effects/Keycard";
import { Button } from "./Button";
import { Reveal } from "./Reveal";
import "./BookingSection.css";

interface Props {
  /** Keeps the form at its 520px desktop width on tablets instead of filling the row. */
  narrowForm?: boolean;
}

/** Spinning key card on Tisha green, next to the room request form. */
export function BookingSection({ narrowForm = false }: Props) {
  // The form is not connected to anything yet: the browser checks the fields and nothing is sent.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => event.preventDefault();

  return (
    <section className="booking">
      <div className="booking-card">
        <Keycard image={media.tishaHotelSideNight} brand={site.name} room="204" guest="Your name" stay="12 to 19 June" />
      </div>
      <div className="booking-request">
        <Reveal><h2 className="t-h2 booking-title">Your key is waiting</h2></Reveal>
        <Reveal className="booking-text" delay={0.1}>
          <p className="t-body">Tell us when you are coming, or call +233 24 170 3838. Reception is open day and night.</p>
        </Reveal>
        <form className={narrowForm ? "booking-form booking-form-narrow" : "booking-form"} onSubmit={handleSubmit}>
          <div className="booking-row">
            <div className="booking-field">
              <input className="booking-input" type="text" name="Name" placeholder="Your name" aria-label="Your name" required />
            </div>
            <div className="booking-field">
              <input className="booking-input" type="email" name="Email" placeholder="Email" aria-label="Email" required />
            </div>
          </div>
          <div className="booking-row">
            <DateField name="Arrival" />
            <DateField name="Departure" />
          </div>
          <div className="booking-field booking-field-select">
            <select className="booking-input" name="Room" aria-label="Room">
              <option value="Any room">Any room</option>
              {roomTypes.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </div>
          <div className="booking-field booking-field-note">
            <textarea className="booking-input" name="Note" placeholder="Anything we should know?" aria-label="Anything we should know?" />
          </div>
          <Button type="submit">Request my key</Button>
        </form>
      </div>
    </section>
  );
}

/** Date input whose "mm/dd/yyyy" hint is greyed like a placeholder until a date is chosen. */
function DateField({ name }: { name: string }) {
  const [value, setValue] = useState("");
  return (
    <div className="booking-field">
      <input className={value ? "booking-input" : "booking-input booking-input-empty"} type="date" name={name}
        aria-label={name} required value={value} onChange={(event) => setValue(event.target.value)} />
    </div>
  );
}
