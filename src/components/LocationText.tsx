import { site } from "../content/site";
import "./LocationText.css";

// Longest first, so a full address becomes one link rather than several.
const PLACE = /(Asuaba, next to Adeiso|Tisha Hotel Asuaba on Google Maps|(?:GPS )?GW-2338-8629|Asuaba)/;

interface Props {
  children: string;
  /** Take the link out of reach while its text is faded out. */
  hidden?: boolean;
}

/** Text in which every mention of where the hotel is links to it on Google Maps.
 *  Do not use inside another link. */
export function LocationText({ children, hidden = false }: Props) {
  return children.split(PLACE).map((part, index) => index % 2 === 0 ? part : (
    <a className={hidden ? "location-link is-hidden" : "location-link"} key={index} href={site.map} target="_blank" rel="noopener noreferrer"
      tabIndex={hidden ? -1 : undefined} aria-label={`${part}, open in Google Maps`}>{part}</a>
  ));
}
