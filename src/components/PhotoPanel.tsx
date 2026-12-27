import { photo } from "../lib/photo";
import { Reveal } from "./Reveal";
import "./PhotoPanel.css";

interface Props { image: string; title: string; text: string }

/** A photo that fills its container, with a title and a line of text at the bottom. */
export function PhotoPanel({ image, title, text }: Props) {
  return (
    <div className="photo-panel">
      <img className="photo-panel-image" {...photo(image, "100vw")} alt="" loading="lazy" decoding="async" />
      <div className="photo-panel-shade" />
      <Reveal className="photo-panel-title" amount={0.2}><h1 className="t-h1">{title}</h1></Reveal>
      <Reveal className="photo-panel-text" amount={0.2} delay={0.12}><p className="t-body">{text}</p></Reveal>
    </div>
  );
}
