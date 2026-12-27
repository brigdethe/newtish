import { Reveal } from "./Reveal";
import "./PageIntro.css";

interface Props { title: string; intro: string }

/** Centred heading at the top of a page. Includes its own page padding, so place it
 *  directly inside the page with no wrapper. */
export function PageIntro({ title, intro }: Props) {
  return (
    <header className="page-intro">
      <div className="page-intro-content">
        <Reveal className="page-intro-title" amount={0.2}>
          <h1 className="t-h1">{title}</h1>
        </Reveal>
        <Reveal className="page-intro-text" amount={0.2} delay={0.12}>
          <p className="t-body">{intro}</p>
        </Reveal>
      </div>
    </header>
  );
}
