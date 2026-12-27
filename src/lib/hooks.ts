import { useLayoutEffect, useState, type RefObject } from "react";
export { useReducedMotion } from "motion/react";

/** Tracks an element's clientWidth / clientHeight. */
export function useElementSize(ref: RefObject<HTMLElement | null>, initial = { w: 1440, h: 900 }) {
  const [size, setSize] = useState(initial);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    return () => observer.disconnect();
  }, [ref]);
  return size;
}
