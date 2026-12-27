import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { media } from "../content/media";
import { site } from "../content/site";
import { Button } from "./Button";
import { LocationText } from "./LocationText";
import "./Footer.css";

/** Tisha's illuminated exterior stays put while the page above slides off it. */
export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-pool"><img className="footer-photo" src={media.tishaNight} alt="" decoding="async" /></div>
      <div className="footer-shade" />

      <div className="footer-invitation">
        <h1 className="t-h1">Say hello before you go</h1>
        <p className="t-body">Leave your email to hear from Tisha Hotel about our rooms.</p>
        <Newsletter />
      </div>

      <div className="footer-details t-nav">
        <div className="footer-column">
          <p className="footer-label">Tisha Hotel</p>
          <p><LocationText>Asuaba, next to Adeiso</LocationText></p>
          <p><LocationText>GPS GW-2338-8629</LocationText></p>
        </div>
        <div className="footer-column">
          <p className="footer-label">Call us any time</p>
          <p><a href={site.phone.href}>{site.phone.label}</a></p>
          <p><a href={site.secondPhone.href}>{site.secondPhone.label}</a></p>
        </div>
        <div className="footer-column">
          {site.nav.map((item) => <p key={item.to}><Link to={item.to}>{item.label}</Link></p>)}
          <p><Link to="/book">Book a room</Link></p>
        </div>
        <div className="footer-column">
          <p><a href={site.whatsapp}>WhatsApp</a></p>
          <p><a href={site.map}>Google Maps</a></p>
          <p>© 2026 Tisha Hotel</p>
        </div>
      </div>
    </footer>
  );
}

/** Not connected to a mailing list yet, so a valid address goes nowhere. Like the original, nothing changes on success. */
function Newsletter() {
  const submit = (event: FormEvent) => event.preventDefault();
  return (
    <form className="footer-newsletter" onSubmit={submit}>
      <div className="footer-field">
        <input type="email" name="Email" placeholder="Your email" required />
      </div>
      <Button type="submit">Subscribe</Button>
    </form>
  );
}
