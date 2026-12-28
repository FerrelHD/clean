"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotionConfig,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cues } from "@/lib/timeline";
import { slotRect, useBox, type Box } from "@/lib/use-box";
import { useCue } from "@/lib/use-cue";
import { useWide } from "@/lib/use-wide";
import { FolderArt } from "./folder";
import { TrafficLights } from "./icons";
import { useOS } from "./os-provider";

const spots = ["typing", "reply", "folder", "window", "bubble"] as const;
type Spot = (typeof spots)[number];
/** "away" is everything before the question about the work, where it has nothing to do. */
type Place = Spot | "away";

const OPEN = -38; // degrees, how far the folder's front leans

/** Small screens scroll on after the folder, so there it is the last stop. */
const placeAt = (b: number, wide: boolean): Place => {
  if (b < cues.ask) return "away";
  if (b < cues.reply) return "typing";
  if (b < cues.folder) return "reply";
  if (b < cues.desk || !wide) return "folder";
  return b < cues.chat ? "window" : "bubble";
};

/** Seconds before it sets off, so what surrounds it can clear out of the way first. */
const delayTo = (to: Spot, from: Spot) => {
  if (to === "folder") return from === "window" ? 0.16 : 0.1;
  if (to === "window") return from === "bubble" ? 0.12 : 0.26;
  if (to === "bubble") return 0.3;
  return from === "folder" ? 0.14 : 0;
};

/** Seconds before its look changes. */
const fadeTo = (to: Spot, from: Spot) => {
  if (to === "folder") return from === "window" ? 0.16 : 0.14;
  if (to === "window") return from === "bubble" ? 0.12 : 0.18;
  if (to === "bubble") return 0.34;
  return from === "folder" ? 0.2 : 0;
};

/** How long the question takes to appear. Scrolled past sooner, there are no dots to stretch. */
const ASKED = 1000;

const bubble = "bubble absolute! inset-0 size-full! max-w-none! overflow-hidden rounded-[inherit]! p-0!";

function measure(layer: HTMLElement, spot: Spot): Box | null {
  // The last bubble must be in view to be a target, so a scrolled chat goes back to its start.
  if (spot === "bubble") document.querySelector("[data-slot=bubble]")?.closest("[role=log]")?.scrollTo(0, 0);
  const slot = slotRect(spot === "typing" ? "typing-dots" : spot, layer);
  if (!slot) return null;
  return { ...slot, r: { folder: 16, window: 24 }[spot as string] ?? Math.min(slot.h / 2, 32), turn: 0 };
}

/**
 * One object is the typing dots, the answer, the folder, the window and the last chat bubble.
 * It only shows while it travels. In between, the real element is visible, which each one
 * reads from a variable on this layer's parent, such as `--show-folder`. Small screens stop
 * at the folder, so there it lives inside the stage.
 */
export function WindowMorph({ beat }: { beat: MotionValue<number> }) {
  const { t } = useOS();
  const layer = useRef<HTMLDivElement>(null);
  const calm = useReducedMotionConfig();
  const box = useBox();
  const opacity = useMotionValue(0);
  const wide = useWide();
  // The front leans as the real one does, and closes as the folder grows. Leaning, a
  // window-sized front would look bent.
  const open = useCue(beat, cues.open, { delay: 0.1 });
  const shut = useMotionValue(0);
  const lid = useTransform(() => open.get() * OPEN * (1 - shut.get()));
  const [place, setPlace] = useState<Place>("away");
  const last = useRef<Place | null>(null);
  const flying = useRef(false);
  const asked = useRef(0);

  useEffect(() => {
    const check = (b: number) => setPlace(placeAt(b, wide));
    check(beat.get());
    return beat.on("change", check);
  }, [beat, wide]);

  const spot = place === "away" ? "typing" : place;
  const [face, setFace] = useState<{ spot: Spot; from: Spot; back: boolean }>({ spot, from: spot, back: false });
  if (face.spot !== spot)
    setFace({ spot, from: face.spot, back: spots.indexOf(spot) < spots.indexOf(face.spot) });

  /** Shows the real element for one spot, or for none while the object is on its way. */
  const show = useCallback((at: Spot | null) => {
    const shell = layer.current?.parentElement;
    spots.forEach((s) => shell?.style.setProperty(`--show-${s}`, s === at ? "1" : "0"));
  }, []);

  useLayoutEffect(() => {
    const root = layer.current;
    if (!root) return;
    let from = last.current;
    last.current = place;
    if (from === "away") asked.current = performance.now();
    const early = performance.now() - asked.current < ASKED;
    if (early && (from === "typing" || from === "reply")) from = "away";
    const land = () => {
      flying.current = false;
      show(spot);
      // The empty window dissolves into the real one, so its contents fade in.
      if (spot === "window" && !calm) animate(opacity, 0, { duration: 0.25 });
      else opacity.jump(0);
    };
    const to = measure(root, spot);
    const still = from === "away" && place !== "window" && place !== "bubble";
    if (!to || !from || from === place || place === "away" || still || calm) {
      if (to) box.jump(to);
      shut.jump(spot === "window" || spot === "bubble" ? 1 : 0);
      return land();
    }

    const start = from === "away" ? "folder" : from;
    if (!flying.current) {
      const at = measure(root, start);
      if (at) box.jump(at);
    }
    flying.current = true;
    // Leaving the window, the empty one first covers the real contents.
    const cover = start === "window" ? 0.14 : 0;
    if (cover) animate(opacity, 1, { duration: cover });
    else opacity.jump(1);
    const hide = setTimeout(() => show(null), cover * 1000);
    const delay = delayTo(spot, start);
    const runs = box.fly(to, { type: "spring", duration: 0.66, bounce: 0.16, delay });
    if (spot === "window") animate(shut, 1, { duration: 0.3, delay: 0.06 });
    if (spot === "folder") animate(shut, 0, { duration: 0.3, delay: 0.4 });
    let current = true;
    // The window hands over just before it settles, so it isn't seen empty for long.
    const sooner = spot === "window" ? setTimeout(land, (delay + 0.42) * 1000) : undefined;
    if (!sooner) Promise.all(runs).then(() => current && land());
    return () => {
      current = false;
      clearTimeout(hide);
      clearTimeout(sooner);
      runs.forEach((run) => run.stop());
    };
  }, [place, spot, calm, box, shut, opacity, show]);

  // It moves to another parent when the screen changes size. Leave nothing hidden behind.
  useEffect(() => {
    const shell = layer.current?.parentElement;
    return () => spots.forEach((s) => shell?.style.removeProperty(`--show-${s}`));
  }, []);

  const look = (name: Spot) => {
    const on = face.spot === name;
    const wait = fadeTo(face.spot, face.from);
    const fades = on ? !face.back : face.back;
    return {
      "data-face": name,
      className: "absolute inset-0 rounded-[inherit]",
      style: {
        zIndex: spots.indexOf(name),
        opacity: on ? 1 : 0,
        transition: fades ? `opacity .24s ${wait}s` : `opacity 0s ${on ? 0 : wait + 0.24}s`,
      } as React.CSSProperties,
    };
  };

  return (
    <div ref={layer} aria-hidden className="morph-layer pointer-events-none max-lg:absolute max-lg:inset-0">
      <motion.div id="window-morph" style={{ ...box.style, opacity }} className="absolute top-0 left-0">
        <span {...look("typing")}>
          <span className={`${bubble} typing flex! items-center justify-center gap-1.5`}>
            <i />
            <i />
            <i />
          </span>
        </span>
        <span {...look("reply")}>
          <span className={`${bubble} flex! items-center px-[1em]! text-xl sm:text-2xl`}>
            <span className="whitespace-nowrap">{t.reply}</span>
          </span>
        </span>
        <span {...look("folder")}>
          <FolderArt lid={lid} />
        </span>
        <span {...look("window")}>
          <span className="absolute inset-0 overflow-hidden rounded-[inherit] bg-panel shadow-window">
            <span
              style={{
                opacity: face.spot === "bubble" ? 0 : 1,
                transition: "opacity .14s .24s",
              }}
              className="absolute inset-y-2 left-2 w-52 max-w-[30%] overflow-hidden rounded-2xl bg-side p-5 shadow-[inset_0_0_0_1px_var(--line)]"
            >
              <TrafficLights />
            </span>
          </span>
        </span>
        <span {...look("bubble")}>
          <span className={`${bubble} grid! place-items-center text-xl`}>
            <span className="whitespace-nowrap">{t.anything}</span>
          </span>
        </span>
      </motion.div>
    </div>
  );
}
