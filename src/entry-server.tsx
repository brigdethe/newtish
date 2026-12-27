import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { App } from "./App";
import { articles } from "./content/journal";
import { media } from "./content/media";
import { rooms } from "./content/rooms";
import { renderedMeta } from "./lib/usePageMeta";

/** Every page that gets its own ready-made HTML file, with the picture shown when its link is shared. */
export const pages = [
  { path: "/", picture: media.liftLobby },
  { path: "/rooms", picture: media.tishaMasterRoom },
  { path: "/experiences", picture: media.tishaStandardRoom },
  { path: "/gallery", picture: media.tishaMasterRoom },
  { path: "/journal", picture: media.tishaHotelDayNative },
  { path: "/book", picture: media.tishaHotelSideNight },
  { path: "/groups", picture: media.tishaHotelDayNative },
  { path: "/404", picture: media.liftLobby },
  ...rooms.map((r) => ({ path: `/rooms/${r.slug}`, picture: r.cover })),
  ...articles.map((a) => ({ path: `/journal/${a.slug}`, picture: a.cover })),
];

export function render(path: string) {
  const html = renderToString(<StrictMode><StaticRouter location={path}><App /></StaticRouter></StrictMode>);
  return { html, ...renderedMeta };
}
