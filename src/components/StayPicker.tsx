import { useId, useState } from "react";
import { site } from "../content/site";
import "./StayPicker.css";

type DateField = "arrival" | "departure";
const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
const fullDateLabel = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Calendar values stay in local time; parsing YYYY-MM-DD with new Date(string) would shift some dates.
const dayKey = (day: Date) => `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
const localDay = (key: string) => {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
};
const firstOfMonth = (day: Date) => new Date(day.getFullYear(), day.getMonth(), 1, 12);
const nightsBetween = (arrival: string, departure: string) => {
  const start = localDay(arrival), end = localDay(departure);
  return Math.round((Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) - Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) / 86400000);
};

/** A stay request, with availability confirmed by reception rather than a simulated inventory check. */
export function StayPicker({ onClose }: { onClose?: () => void }) {
  const headingId = useId();
  const calendarId = useId();
  const [today] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  });
  const [month, setMonth] = useState(() => firstOfMonth(today));
  const [arrival, setArrival] = useState("");
  const [departure, setDeparture] = useState("");
  const [selecting, setSelecting] = useState<DateField>("arrival");
  const [guests, setGuests] = useState(2);
  const [checked, setChecked] = useState(false);
  const todayKey = dayKey(today);
  const valid = Boolean(arrival && departure && departure > arrival);
  const nights = valid ? nightsBetween(arrival, departure) : 0;
  const monthStartOffset = (month.getDay() + 6) % 7;
  const monthDays = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const slots = Math.ceil((monthStartOffset + monthDays) / 7) * 7;
  const canGoBack = month.getFullYear() > today.getFullYear() || month.getMonth() > today.getMonth();

  const selectDate = (key: string) => {
    setChecked(false);
    if (selecting === "arrival" || !arrival || key <= arrival) {
      setArrival(key);
      if (!departure || key >= departure || selecting === "departure") setDeparture("");
      setSelecting("departure");
    } else {
      setDeparture(key);
      setSelecting("arrival");
    }
  };
  const clearDates = () => {
    setArrival(""); setDeparture(""); setChecked(false); setSelecting("arrival");
    setMonth(firstOfMonth(today));
  };
  const requestText = valid ? `Hello Tisha Hotel, please confirm availability for ${guests} ${guests === 1 ? "guest" : "guests"}, arriving ${fullDateLabel.format(localDay(arrival))} and departing ${fullDateLabel.format(localDay(departure))} (${nights} ${nights === 1 ? "night" : "nights"}). Thank you.` : "";

  return (
    <section className="stay-picker" aria-labelledby={headingId}>
      <div className="stay-picker-heading">
        <h2 id={headingId}>Make yourself at home</h2>
        <p>Choose your dates and who is coming.</p>
      </div>

      <div className="stay-picker-guests">
        <div><span>Guests</span></div>
        <div className="stay-picker-stepper">
          <button type="button" aria-label="Remove one guest" disabled={guests === 1} onClick={() => { setGuests(guests - 1); setChecked(false); }}>−</button>
          <output aria-label="Number of guests" aria-live="polite">{guests}</output>
          <button type="button" aria-label="Add one guest" disabled={guests === 12} onClick={() => { setGuests(guests + 1); setChecked(false); }}>+</button>
        </div>
      </div>

      <div className="stay-picker-calendar" id={calendarId}>
        <div className="stay-picker-month">
          <button type="button" className="stay-picker-month-button" aria-label="Previous month" disabled={!canGoBack}
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1, 12))}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m10 3-5 5 5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <h3 aria-live="polite">{monthLabel.format(month)}</h3>
          <button type="button" className="stay-picker-month-button" aria-label="Next month"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1, 12))}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
        <p className="stay-picker-calendar-hint" aria-live="polite">Select your {selecting === "arrival" ? "check-in" : "check-out"} date</p>
        <div className="stay-picker-weekdays" aria-hidden="true">{weekdays.map((day) => <span key={day}>{day}</span>)}</div>
        <div className="stay-picker-days" role="group" aria-label={`${monthLabel.format(month)} dates`}>
          {Array.from({ length: slots }, (_, index) => {
            const dayNumber = index - monthStartOffset + 1;
            if (dayNumber < 1 || dayNumber > monthDays) return <span key={index} aria-hidden="true" />;
            const date = new Date(month.getFullYear(), month.getMonth(), dayNumber, 12);
            const key = dayKey(date);
            const selected = key === arrival || key === departure;
            const inRange = Boolean(arrival && departure && key > arrival && key < departure);
            const state = key === arrival ? ", check-in" : key === departure ? ", check-out" : inRange ? ", in your stay" : "";
            return <button type="button" key={key} className={`stay-picker-day${selected ? " is-selected" : ""}${inRange ? " is-in-range" : ""}`}
              disabled={key < todayKey} aria-label={`${fullDateLabel.format(date)}${state}`} aria-pressed={selected}
              aria-current={key === todayKey ? "date" : undefined} onClick={() => selectDate(key)}>{dayNumber}</button>;
          })}
        </div>
      </div>

      <div className="stay-picker-summary">
        <span aria-live="polite">{valid ? `${nights} ${nights === 1 ? "night" : "nights"} · ${guests} ${guests === 1 ? "guest" : "guests"}` : "Select two dates to continue"}</span>
        <button type="button" className="stay-picker-clear" disabled={!arrival && !departure} onClick={clearDates}>Clear dates</button>
      </div>
      <button type="button" className="stay-picker-check" disabled={!valid} onClick={() => setChecked(true)}>Check availability</button>
      {checked && valid && <div className="stay-picker-result" role="status">
        <p>Reception will confirm availability for your stay.</p>
        <div className="stay-picker-result-links">
          <a href={`${site.whatsapp}?text=${encodeURIComponent(requestText)}`} target="_blank" rel="noopener noreferrer" onClick={onClose}>Ask on WhatsApp <span aria-hidden="true">↗</span></a>
        </div>
      </div>}
    </section>
  );
}

