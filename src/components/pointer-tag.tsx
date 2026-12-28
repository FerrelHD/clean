"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { useOS } from "./os-provider";

const spring = { stiffness: 700, damping: 45, mass: 0.6 };

/** The little "you" tag that follows a mouse. Touch screens never see it. */
export function PointerTag() {
  const { t } = useOS();
  const [on, setOn] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, spring);
  const sy = useSpring(y, spring);
  useEffect(() => {
    const root = document.documentElement;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x.set(e.clientX + 14);
      y.set(e.clientY + 18);
      setOn(true);
    };
    const leave = () => setOn(false);
    window.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
    };
  }, [x, y]);
  return (
    <motion.span
      aria-hidden
      style={{ x: sx, y: sy }}
      className={`pointer-events-none fixed top-0 left-0 z-90 rounded-lg rounded-tl-sm bg-accent px-2.5 py-1 text-xs font-semibold text-white shadow-md transition-opacity ${on ? "" : "opacity-0"}`}
    >
      {t.you}
    </motion.span>
  );
}
