"use client";

import { motion, useMotionValueEvent, useReducedMotionConfig, type MotionValue } from "motion/react";
import { useEffect, useState } from "react";
import { useGesture } from "@/lib/use-gesture";
import type { useNudge } from "@/lib/use-nudge";
import { Note } from "./morph";
import { Contact } from "./contact";
import { chatMotion } from "./flying-face";
import { useNow, useOS } from "./os-provider";
import { Rolling } from "./rolling";
import { Wallpaper } from "./wallpaper";
import { Words } from "./words";

/** The lock screen is a sheet over the page. Scrolling, swiping or tapping lifts it, and going
 * back up from the hero brings it down again. */
export function Lock({ beat, hand }: { beat: MotionValue<number>; hand: ReturnType<typeof useNudge>["hand"] }) {
  const { t, lang, phase, setPhase, device, atHome } = useOS();
  const now = useNow();
  const calm = useReducedMotionConfig();
  const locked = phase === "lock";
  const format = (o: Intl.DateTimeFormatOptions) =>
    now ? new Intl.DateTimeFormat(lang, o).format(now) : "\u00a0";
  const next = calm ? "hero" : "chat";
  const [top, setTop] = useState(true);
  useMotionValueEvent(beat, "change", (b) => setTop(b <= 0));

  // Onwards: lock, chat, hero. Back: hero, the chat as it was left, lock.
  useGesture({
    active: atHome && (phase !== "hero" || (top && !device)),
    hold: phase !== "hero",
    onStep: (direction) => {
      if (direction > 0) {
        if (locked) setPhase(next);
        else if (phase === "recall") setPhase("hero");
      } else if (phase === "hero" && !calm) setPhase("recall");
      else if (!locked) setPhase("lock");
    },
  });

  const clock = (
    <div className="lock-clock">
      <p className="text-lg font-medium sm:text-2xl">
        {format({ weekday: "long", month: "long", day: "numeric" })}
      </p>
      <p className="lock-time leading-[1.02] font-semibold tracking-[-.02em] tabular-nums">
        <Rolling
          text={now ? format({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).replace(".", ":") : "00:00"}
        />
      </p>
    </div>
  );

  return (
    <motion.section
      inert={!locked}
      initial={false}
      animate={
        locked
          ? { y: "0%", visibility: "visible" }
          : { y: "-104%", transitionEnd: { visibility: "hidden" } }
      }
      transition={{ type: "spring", duration: 0.95, bounce: 0 }}
      // Its round corners wait just below the screen, so they are there from the first pixel.
      className="lock absolute inset-x-0 top-0 -bottom-14 z-20 flex flex-col items-center overflow-hidden rounded-b-[56px] px-4 pb-[calc(25svh+3.5rem)] text-center text-white shadow-2xl"
    >
      <Wallpaper />
      {clock}
      {/* He hangs in front of the clock, and throws a shadow on it: the same digits, dark, seen only around him. */}
      <div aria-hidden className="lock-front">
        <div className="lock-shade">{clock}</div>
        <div className="lock-figure">
          <div className="photo" />
        </div>
      </div>
      {/* The visible notification is the morph above this sheet. This holds its spot and its click. */}
      <button
        type="button"
        data-slot="note"
        data-cursor={t.cursor.open}
        {...hand}
        onClick={() => setPhase(next)}
        className="relative mt-auto touch-none w-full max-w-[29rem] rounded-[27px]"
      >
        <span className="invisible">
          <Note t={t} slot="note-face" />
        </span>
        <span className="sr-only">{t.hey}</span>
      </button>
    </motion.section>
  );
}

const pop = { type: "spring", duration: 0.45, bounce: 0.3 } as const;

/**
 * Plays by itself between the lock screen and the hero. `onTyping` moves the morph along.
 * Coming back from the hero it is all there already, and waits to be scrolled either way.
 */
export function Chat({ onTyping }: { onTyping: () => void }) {
  const { t, phase, setPhase } = useOS();
  const playing = phase === "chat";
  const recalled = phase === "recall";
  const on = playing || recalled;
  const [answered, setAnswered] = useState(false);
  if (phase === "lock" && answered) setAnswered(false);
  // Whether the typing dots had come out, and so have to go back in when the screen locks.
  const [dotted, setDotted] = useState(false);
  const [was, setWas] = useState(phase);
  if (was !== phase) {
    setWas(phase);
    if (on) setDotted(recalled);
  }
  useEffect(() => {
    if (!playing) return;
    const steps = [
      setTimeout(() => setAnswered(true), 950),
      setTimeout(() => {
        setDotted(true);
        onTyping();
      }, 1700),
      setTimeout(() => setPhase("hero"), 2850),
    ];
    return () => steps.forEach(clearTimeout);
  }, [playing, onTyping, setPhase]);
  return (
    <motion.section
      inert={!on}
      initial={false}
      {...chatMotion(phase)}
      data-slides
      className="pointer-events-none absolute inset-0 z-10 mx-auto flex max-w-3xl flex-col items-center px-5 pt-[9svh]"
    >
      <Contact label={t.online} borrowed named={phase !== "lock"} />
      <div className="mt-[8svh] w-full space-y-3 text-xl sm:text-2xl">
        <p className="bubble opacity-(--hey,0)" data-slot="hey" data-tail>
          {t.hey}
        </p>
        <motion.p
          initial={false}
          animate={answered || recalled ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 }}
          transition={pop}
          style={{ originX: 1, originY: 1 }}
          data-slot="who"
          className="bubble"
          data-me
          data-tail
        >
          <Words text={t.who} on={answered || recalled} />
        </motion.p>
        <div data-slot="typing" className="h-13 w-20">
          {/* The dots are the morph. These only stand in while it flies off to the notification. */}
          {phase === "lock" && dotted && (
            <span className="bubble typing dots-back flex size-full! items-center justify-center gap-1.5 p-0!">
              <i />
              <i />
              <i />
            </span>
          )}
        </div>
      </div>
    </motion.section>
  );
}
