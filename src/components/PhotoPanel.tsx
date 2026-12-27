import { photo } from "../lib/photo";
import { Reveal } from "./Reveal";
import "./PhotoPanel.css";

interface Props {
  image: string;
  title: string;
  text: string;
  /** For panels that slide over each other: the words sit at the top, where the next panel covers them last,
   *  and show at once, so they can be read even on a fast scroll. */
  stacked?: boolean;
}

/** A photo that fills its container, with a title and a line of text at the bottom, or at the top when stacked. */
export function PhotoPanel({ image, title, text, stacked = false }: Props) {
  return (
    <div className={stacked ? "photo-panel photo-panel-stacked" : "photo-panel"}>
      <img className="photo-panel-image" {...photo(image, "100vw")} alt="" loading="lazy" decoding="async" />
      <div className="photo-panel-shade" />
      {stacked ? <>
        <div className="photo-panel-title"><h1 className="t-h1">{title}</h1></div>
        <div className="photo-panel-text"><p className="t-body">{text}</p></div>
      </> : <>
        <Reveal className="photo-panel-title" amount={0.2}><h1 className="t-h1">{title}</h1></Reveal>
        <Reveal className="photo-panel-text" amount={0.2} delay={0.12}><p className="t-body">{text}</p></Reveal>
      </>}
    </div>
  );
}
