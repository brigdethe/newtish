import { motion } from "motion/react";
import { Button } from "../components/Button";
import { Fact } from "../components/Fact";
import { PageIntro } from "../components/PageIntro";
import { PhotoPanel } from "../components/PhotoPanel";
import { Reveal } from "../components/Reveal";
import { weddings, type WeddingMoment } from "../content/weddings";
import { photo } from "../lib/photo";
import { usePageMeta } from "../lib/usePageMeta";
import "./Weddings.css";

const cardSizes = "(min-width: 1200px) calc((min(100vw - 128px, 1200px) - 48px) / 3), (min-width: 810px) calc((min(100vw - 80px, 1200px) - 24px) / 2), calc(100vw - 40px)";

const REVEAL_AMOUNT = 0.2;
const STAGGER = 0.12;

/** The photo eases in slowly on hover and springs back faster. */
const zoomIn = { scale: 1.05, transition: { type: "spring", bounce: 0, duration: 1 } } as const;
const zoomOut = { type: "spring", bounce: 0.2, duration: 0.4 } as const;

function SectionHeading({ title, text }: { title: string; text: string }) {
  return (
    <div className="weddings-heading">
      <Reveal amount={REVEAL_AMOUNT}><h2 className="t-h2">{title}</h2></Reveal>
      <Reveal className="weddings-heading-text" amount={REVEAL_AMOUNT} delay={STAGGER}><p className="t-body">{text}</p></Reveal>
    </div>
  );
}

/** Room photography for each kind of group. */
function MomentCard({ title, note, image }: WeddingMoment) {
  return (
    <div className="weddings-card">
      <div className="weddings-card-frame">
        <motion.div className="weddings-card-photo" whileHover={zoomIn} transition={zoomOut}>
          <img {...photo(image, cardSizes)} alt="" loading="lazy" decoding="async" />
        </motion.div>
      </div>
      <h3 className="t-h4">{title}</h3>
      <p className="t-small">{note}</p>
    </div>
  );
}

export default function Weddings() {
  const { meta, intro, moments, longTable, weekend, callToAction } = weddings;
  usePageMeta(meta.title, meta.description);

  return (
    <>
      <PageIntro title={intro.title} intro={intro.text} />

      <section className="weddings-moments">
        <div className="weddings-content">
          <SectionHeading title={moments.title} text={moments.text} />
          <div className="weddings-cards">
            {moments.cards.map((card, index) => (
              <Reveal key={card.title} className="weddings-card-slot" amount={REVEAL_AMOUNT} delay={index * STAGGER}>
                <MomentCard {...card} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <div className="weddings-long-table">
        <PhotoPanel image={longTable.image} title={longTable.title} text={longTable.text} />
      </div>

      <section className="weddings-weekend">
        <div className="weddings-content">
          <SectionHeading title={weekend.title} text={weekend.text} />
          <div className="weddings-facts">
            {weekend.facts.map((fact) => <Fact key={fact.label} label={fact.label} value={fact.value} />)}
          </div>
        </div>
      </section>

      <section className="weddings-cta">
        <Reveal className="weddings-cta-title" amount={REVEAL_AMOUNT}><h2 className="t-h2">{callToAction.title}</h2></Reveal>
        <Button to="/book" variant="book">{callToAction.button}</Button>
      </section>
    </>
  );
}
