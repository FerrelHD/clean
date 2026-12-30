import { animate, useMotionValue, useTransform, type MotionValue, type ValueAnimationTransition } from "motion/react";
import { useMemo } from "react";

export type Box = { x: number; y: number; w: number; h: number; r: number; turn: number };

/** A rounded box whose place, size and shape can jump or spring together. */
export function useBox() {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const w = useMotionValue(0);
  const h = useMotionValue(0);
  const r = useMotionValue(0);
  const turn = useMotionValue(0);
  return useMemo(() => {
    const parts = { x, y, w, h, r, turn };
    const keys = Object.keys(parts) as (keyof Box)[];
    return {
      style: { x, y, width: w, height: h, borderRadius: r, rotate: turn },
      jump: (to: Box) => keys.forEach((k) => parts[k].jump(to[k])),
      fly: (to: Box, spring: ValueAnimationTransition<number>) =>
        keys.map((k) => animate(parts[k], to[k], spring)),
    };
  }, [x, y, w, h, r, turn]);
}

/** Skips everything inside while it can't be seen, including animations that would keep running. */
export const useSkipped = (opacity: MotionValue<number>) =>
  useTransform(opacity, (o) => (o > 0 ? "visible" : "hidden"));

/** How much the loading picture grows before it flies to the notification, as in globals.css. */
export const SWELL = 1.3;

/** The loading picture in the middle of the screen, for whatever takes over from it. */
export function bootBox(page: HTMLElement, scale = 1): Box {
  const size = 176 * scale;
  return {
    x: (page.offsetWidth - size) / 2,
    y: (page.offsetHeight - size) / 2,
    w: size,
    h: size,
    r: size * 0.26,
    turn: 0,
  };
}

/**
 * Where a `data-slot` element sits, measured from the top left corner of `origin`. Inside
 * something that slides in and out (`data-slides`), this is where it will come to rest.
 */
export function slotRect(name: string, origin: Element) {
  const el = document.querySelector(`[data-slot=${name}]`);
  const slot = el?.getBoundingClientRect();
  if (!el || !slot?.width) return null;
  const slides = el.closest("[data-slides]");
  const slid = slides ? new DOMMatrix(getComputedStyle(slides).transform).f : 0;
  const from = origin.getBoundingClientRect();
  return { x: slot.x - from.x, y: slot.y - from.y - slid, w: slot.width, h: slot.height };
}
