"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { slotRect, useBox } from "@/lib/use-box";
import { AppIcon } from "./icons";
import { Avatar } from "./menu-bar";
import { useOS } from "./os-provider";

type Phase = ReturnType<typeof useOS>["phase"];

/** How the conversation enters and leaves. It rises away as the hero takes over. */
export const chatMotion = (phase: Phase) => ({
  animate: { opacity: phase === "chat" || phase === "recall" ? 1 : 0, y: phase === "hero" ? -110 : 0 },
  transition: {
    opacity: { duration: 0.28, delay: phase === "recall" ? 0.3 : 0 },
    y: { type: "spring", duration: 0.6, bounce: 0, delay: phase === "recall" ? 0.24 : 0 },
  } as const,
  // On a busy computer the fade can end without its last frame, which left the portrait showing
  // behind the menu bar. This hides it whatever happens to the fade.
  style: phase === "hero" ? ({ visibility: "hidden", transition: "visibility 0s .35s" } as const) : undefined,
});

/**
 * The one portrait shared by the notification and the head of the chat. It lifts off the
 * notification and grows, dropping the app icon, and flies back when the screen locks.
 */
export function FlyingFace() {
  const { phase } = useOS();
  const root = useRef<HTMLDivElement>(null);
  const calm = useReducedMotionConfig();
  const { style, jump, fly } = useBox();
  const locked = phase === "lock";
  const last = useRef<boolean | null>(null);
  const flying = useRef(false);

  useLayoutEffect(() => {
    const page = root.current;
    if (!page) return;
    const measure = () => {
      const lock = locked && page.parentElement?.parentElement?.querySelector(".lock");
      const slot = slotRect(locked ? "note-face" : "chat-face", lock || page.parentElement!);
      return slot && { ...slot, r: slot.w / 2, turn: 0 };
    };
    const to = measure();
    const from = last.current;
    last.current = locked;
    let stop = () => {};
    if (to && from !== null && from !== locked && !calm) {
      flying.current = true;
      const runs = fly(to, { type: "spring", duration: 0.75, bounce: 0.14 });
      let current = true;
      Promise.all(runs).then(() => current && (flying.current = false));
      stop = () => {
        current = false;
        runs.forEach((run) => run.stop());
      };
    } else if (to) jump(to);

    // Follow the slot when the layout changes.
    const snap = () => {
      const at = measure();
      if (at && !flying.current) jump(at);
    };
    const watch = new ResizeObserver(snap);
    watch.observe(page);
    document.fonts?.ready.then(snap);
    return () => {
      stop();
      watch.disconnect();
    };
  }, [locked, calm, jump, fly]);

  const look = chatMotion(phase);
  return (
    <motion.div
      ref={root}
      aria-hidden
      initial={false}
      animate={locked ? { opacity: 1, y: 0 } : look.animate}
      transition={look.transition}
      style={look.style}
      className="pointer-events-none absolute inset-0 z-10"
    >
      <motion.div id="face" style={style} className="absolute top-0 left-0">
        <Avatar className="size-full" />
        <span
          className="absolute -right-[11.5%] -bottom-[7.7%] size-[46%] transition-[scale] duration-300"
          style={{ scale: locked ? 1 : 0, transitionDelay: locked ? ".3s" : "0s" }}
        >
          <AppIcon id="chat" className="size-full" />
        </span>
      </motion.div>
    </motion.div>
  );
}
