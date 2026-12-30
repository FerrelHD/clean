"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";

const spring = { stiffness: 700, damping: 45, mass: 0.6 };

/** A word beside the mouse saying what a click does. Set it with `data-cursor`. */
export function PointerLabel() {
  const [label, setLabel] = useState("");
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, spring);
  const sy = useSpring(y, spring);
  useEffect(() => {
    const root = document.documentElement;
    let target: Element | null = null;
    const read = () => setLabel(target?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? "");
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      // Stay on screen near the right and bottom edges.
      x.set(Math.min(e.clientX + 20, root.clientWidth - 76));
      y.set(Math.min(e.clientY + 20, root.clientHeight - 36));
    };
    // Also fires when something moves under a still mouse, for example while scrolling.
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      move(e);
      target = e.target as Element;
      read();
    };
    const leave = () => setLabel("");
    const click = () => requestAnimationFrame(read); // "play" turns into "pause"
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerover", over);
    window.addEventListener("click", click);
    root.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      window.removeEventListener("click", click);
      root.removeEventListener("pointerleave", leave);
    };
  }, [x, y]);
  return (
    <motion.div
      aria-hidden
      style={{ x: sx, y: sy }}
      className="pointer-events-none fixed top-0 left-0 z-90"
    >
      <AnimatePresence>
        {label && (
          <motion.span
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ type: "spring", bounce: 0.3, duration: 0.3 }}
            style={{ originX: 0, originY: 0 }}
            className="block rounded-full bg-[#d7262b] px-3 py-1 text-xs font-semibold text-white shadow-md ring-1 ring-white/25"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
