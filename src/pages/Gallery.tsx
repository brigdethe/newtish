import { BookingCta } from "../components/BookingCta";
import { PageIntro } from "../components/PageIntro";
import { shutterWindows } from "../content/experiences";
import { Shutters } from "../effects/Shutters";
import { usePageMeta } from "../lib/usePageMeta";
import "./Gallery.css";

/** The original interactive windows, given their own page. */
export default function Gallery() {
  usePageMeta(
    "Gallery | Tisha Hotel",
    "Open a window onto Tisha Hotel. Explore the rooms and comforts that come with your stay in Asuaba, next to Adeiso.",
  );

  return (
    <div className="gallery-page">
      <PageIntro
        title="Open a window"
        intro="Nine comforts that come with your stay, each one behind a shutter."
      />
      <Shutters windows={shutterWindows} />
      <BookingCta />
    </div>
  );
}
