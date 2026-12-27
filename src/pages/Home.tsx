import { BookingSection } from "../components/BookingSection";
import { Button } from "../components/Button";
import { ComfortIntro } from "../components/ComfortIntro";
import { PhotoPanel } from "../components/PhotoPanel";
import { Reveal } from "../components/Reveal";
import { shutterWindows } from "../content/experiences";
import { media } from "../content/media";
import { rooms } from "../content/rooms";
import { dining, floors, notes, postcards, site } from "../content/site";
import { Guestbook } from "../effects/Guestbook";
import { Lift } from "../effects/Lift";
import { Linen } from "../effects/Linen";
import { Peephole } from "../effects/Peephole";
import { PostcardIntro } from "../effects/PostcardIntro";
import { Shutters } from "../effects/Shutters";
import { usePageMeta } from "../lib/usePageMeta";
import "./Home.css";

const sheets = rooms.map((r) => ({ image: r.cover, title: r.name, detail: `From ${r.price} a night`, to: `/rooms/${r.slug}` }));

// Keep the original shutters available while the quieter introduction is in use.
const showWindows = false;

const metaTitle = "Tisha Hotel, your home away from home in Asuaba";
const metaDescription = "Tisha Hotel is a comfortable hotel in Asuaba, next to Adeiso. Junior Suite, Standard Room and Master Room from GH₵350 a night, with free WiFi, DStv, 24-hour power and security.";

export default function Home() {
  usePageMeta(metaTitle, metaDescription);
  return (
    <>
      <div className="home-lift"><Lift floors={floors} introDelay={2.9} /></div>
      <ComfortIntro>
        <div className="home-peephole">
          <Peephole view={media.tishaMasterRoom} door={media.doorCutout} caption="Someone left the light on for you"
            headline="Your home away from home"
            subline="A comfortable hotel in Asuaba, next to Adeiso, with someone at the front desk day and night." />
        </div>
      </ComfortIntro>
      <section className="home-rooms">
        <div className="home-rooms-heading">
          <Reveal className="home-rooms-title"><h2 className="t-h2">Rooms, ready when you are</h2></Reveal>
          <Reveal className="home-rooms-note" delay={0.15}><p className="t-small">Every sheet is a room. Drag the line, or pick the one that suits you.</p></Reveal>
        </div>
        <div className="home-linen"><Linen sheets={sheets} /></div>
        <Button to="/book" variant="book">Book a room</Button>
      </section>
      {showWindows && <section className="home-experiences">
        <div className="home-experiences-heading">
          <Reveal><h1 className="t-h1">Open a window</h1></Reveal>
          <Reveal delay={0.15}><p className="t-body">Nine comforts that come with your stay, each one behind a shutter.</p></Reveal>
          <div className="home-experiences-spacer" />
        </div>
        <Shutters windows={shutterWindows} />
      </section>}
      <section className="home-dining">
        {dining.map((d) => <div className="home-dining-panel" key={d.title}><PhotoPanel {...d} stacked /></div>)}
      </section>
      <section className="home-guestbook"><div><Guestbook notes={notes} /></div></section>
      <BookingSection />
      <PostcardIntro images={postcards} brand={site.name} />
    </>
  );
}
