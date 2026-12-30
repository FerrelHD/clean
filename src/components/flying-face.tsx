"use client";

import { animate, motion, useReducedMotionConfig } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { bootLeft } from "@/lib/timeline";
import { bootBox, slotRect, SWELL, useBox } from "@/lib/use-box";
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
 * The one portrait shared by the loading screen, the notification and the head of the chat. It
 * lands on the notification as the loading screen goes, lifts off it and grows, dropping the app
 * icon, and flies back when the screen locks.
 */
export function FlyingFace() {
  const { phase } = useOS();
  const root = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const badge = useRef<HTMLSpanElement>(null);
  const calm = useReducedMotionConfig();
  const { style, jump, fly } = useBox();
  const locked = phase === "lock";
  const last = useRef<boolean | null>(null);
  const flying = useRef(false);
  const redo = useRef(false);

  useLayoutEffect(() => {
    const page = root.current?.closest<HTMLElement>("[data-page]");
    if (!page) return;
    const measure = () => {
      const lock = locked && page.parentElement?.querySelector(".lock");
      const slot = slotRect(locked ? "note-face" : "chat-face", lock || page);
      return slot && { ...slot, r: slot.w / 2, turn: 0 };
    };
    const to = measure();
    const from = redo.current && last.current === locked ? null : last.current;
    redo.current = false;
    last.current = locked;
    let stop = () => {};
    const wait = from === null && locked ? bootLeft() : 0;
    if (to && !calm && (wait || (from !== null && from !== locked))) {
      flying.current = true;
      if (wait) jump(bootBox(page, SWELL));
      // Until the loading picture has grown over it, this one would stick out from behind.
      const hidden = wait
        ? face.current?.animate({ visibility: ["hidden", "hidden"] }, { duration: Math.max(0, wait - 0.1) * 1000, fill: "backwards" })
        : null;
      if (hidden) hidden.startTime = performance.now(); // not with the next frame, see boot.tsx
      const runs = fly(to, { type: "spring", duration: 0.75, bounce: wait ? 0.34 : 0.14, delay: wait });
      const pop =
        wait && badge.current
          ? animate(badge.current, { scale: [0, 1] }, { type: "spring", duration: 0.45, bounce: 0.35, delay: wait + 0.5 })
          : null;
      let current = true;
      Promise.all(runs).then(() => {
        if (current) flying.current = false;
      });
      stop = () => {
        current = false;
        runs.forEach((run) => run.stop());
        pop?.complete();
        hidden?.cancel();
        // React runs effects twice while developing. The second run has to start over.
        if (wait && flying.current) redo.current = true;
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
      <motion.div ref={face} id="face" style={style} className="absolute top-0 left-0">
        <Avatar className="size-full rounded-[inherit]!" />
        <span
          className="absolute -right-[11.5%] -bottom-[7.7%] size-[46%] transition-[scale] duration-300"
          style={{ scale: locked ? 1 : 0, transitionDelay: locked ? ".3s" : "0s" }}
        >
          <span ref={badge} className="block size-full">
            <AppIcon id="chat" className="size-full" />
          </span>
        </span>
      </motion.div>
    </motion.div>
  );
}
