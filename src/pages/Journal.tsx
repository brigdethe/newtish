import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { PageIntro } from "../components/PageIntro";
import { Reveal } from "../components/Reveal";
import { articles } from "../content/journal";
import { photo } from "../lib/photo";
import { usePageMeta } from "../lib/usePageMeta";
import "./Journal.css";

const photoSpring = { type: "spring", bounce: 0, duration: 1 } as const;

/** How wide the photo is shown at each screen size. */
const photoSizes =
  "(min-width: 1200px) 460px, (min-width: 810px) and (max-width: 1199.98px) 340px, (max-width: 809.98px) min(100vw - 48px, 1100px)";

export default function Journal() {
  usePageMeta(
    "Guide | Tisha Hotel",
    "The Tisha Hotel guest guide: how to find us in Asuaba, check-in times, choosing a room and everything else guests ask us.",
  );

  return (
    <>
      <PageIntro
        title="Notes from the hotel"
        intro="The things guests ask us most, written down so you have them to hand."
      />
      <section className="journal-list">
        <div className="journal-articles">
          {articles.map(({ slug, title, topic, summary, cover }) => (
            <Reveal key={slug} amount={0.2}>
              <Link className="journal-row" to={`/journal/${slug}`}>
                <div className="journal-cover">
                  <motion.img
                    className="journal-photo"
                    {...photo(cover, photoSizes)}
                    alt={`${title}, from the Tisha Hotel guide`}
                    decoding="async"
                    loading="lazy"
                    whileHover={{ scale: 1.05, transition: photoSpring }}
                  />
                </div>
                <div className="journal-text">
                  <p className="journal-date t-small">{topic}</p>
                  <h3 className="journal-title t-h2s">{title}</h3>
                  <p className="journal-summary t-body">{summary}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
