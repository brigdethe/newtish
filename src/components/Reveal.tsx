import { motion } from "motion/react";
import type { ReactNode } from "react";

interface Props { children: ReactNode; delay?: number; amount?: number; y?: number; className?: string }

/** The site's one entrance animation: rise 40px and fade in, once, on a soft spring.
 *  willChange stays on afterwards, as in the original: it affects how the text is smoothed. */
export function Reveal({ children, delay = 0, amount = 0.3, y = 40, className }: Props) {
  return (
    <motion.div className={className} style={{ willChange: "transform" }} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }} transition={{ type: "spring", bounce: 0, duration: 1.2, delay }}>
      {children}
    </motion.div>
  );
}
