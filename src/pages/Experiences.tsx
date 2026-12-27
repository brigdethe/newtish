import { motion } from "motion/react";
import { BookingCta } from "../components/BookingCta";
import { PageIntro } from "../components/PageIntro";
import { Reveal } from "../components/Reveal";
import { experiences } from "../content/experiences";
import { photo } from "../lib/photo";
import { usePageMeta } from "../lib/usePageMeta";
import "./Experiences.css";

const photoSpring = { type: "spring", bounce: 0, duration: 1 } as const;

/** How wide the photo is shown at each screen size. */
const photoSizes =
  "(min-width: 1200px) max((min(100vw - 128px, 1320px) - 56px) / 3, 50px), (min-width: 810px) and (max-width: 1199.98px) max((min(100vw - 80px, 1320px) - 24px) / 2, 50px), (max-width: 809.98px) max(min(100vw - 48px, 1320px), 50px)";

export default function Experiences() {
  usePageMeta(
    "Comforts | Tisha Hotel",
    "What comes with your stay at Tisha Hotel in Asuaba: free WiFi, DStv, a stocked minibar, air conditioning, 24-hour power and round-the-clock security.",
  );

  return (
    <>
      <PageIntro
        title="Comforts with every stay"
        intro="WiFi, DStv, a cool room and a power supply that stays on. Need anything else? Ask at the desk."
      />
      <section className="experiences-list">
        <div className="experiences-grid">
          {experiences.map(({ title, when, text, image, alt, objectPosition, objectFit }) => (
            <Reveal key={title} className="experiences-card" amount={0.2}>
              <div className="experiences-image">
                <motion.img
                  className="experiences-photo"
                  {...photo(image, photoSizes)}
                  alt={alt}
                  style={{ objectPosition, objectFit, transformOrigin: objectPosition, backgroundColor: objectFit === "contain" ? "#1f552b" : undefined }}
                  decoding="async"
                  whileHover={{ scale: 1.05, transition: photoSpring }}
                />
              </div>
              <p className="experiences-when t-small">{when}</p>
              <h3 className="experiences-title t-h4">{title}</h3>
              <p className="experiences-text t-small">{text}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <BookingCta />
    </>
  );
}
