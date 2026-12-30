"use client";

import { animate, motion, useMotionValue, useReducedMotionConfig, useTransform } from "motion/react";
import { useLayoutEffect, useRef } from "react";

/** Flies from where it was said, a suggestion or the text field, to its place in the chat. */
export function Sent({ text, from, tail = true }: { text: string; from: DOMRect; tail?: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const calm = useReducedMotionConfig();
  // How much of the way is left. The offset it starts with is measured once it has its place.
  const way = useMotionValue(0);
  const start = useRef({ x: 0, y: 0, scale: 1 });
  const x = useTransform(way, (w) => start.current.x * w);
  const y = useTransform(way, (w) => start.current.y * w);
  const scale = useTransform(way, (w) => 1 - (1 - start.current.scale) * w);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || calm) return;
    const box = el.parentElement!.getBoundingClientRect();
    const at = { x: box.x + el.offsetLeft, y: box.y + el.offsetTop };
    start.current = {
      x: from.x + from.width / 2 - at.x - el.offsetWidth / 2,
      y: from.y + from.height / 2 - at.y - el.offsetHeight / 2,
      scale: Math.min(1, from.height / el.offsetHeight),
    };
    way.jump(1);
    const run = animate(way, 0, { type: "spring", duration: 0.6, bounce: 0.2 });
    return () => run.stop();
  }, [from, calm, way]);
  return (
    <motion.p ref={ref} style={{ x, y, scale }} className="bubble break-words" data-me data-tail={tail}>
      {text}
    </motion.p>
  );
}
