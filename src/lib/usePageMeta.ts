import { useEffect } from "react";

/** Filled while a page is rendered at build time; read by src/entry-server.tsx. */
export const renderedMeta = { title: "", description: "" };

/** Sets the tab title and search description for a page. */
export function usePageMeta(title: string, description: string) {
  if (import.meta.env.SSR) Object.assign(renderedMeta, { title, description });
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
}
