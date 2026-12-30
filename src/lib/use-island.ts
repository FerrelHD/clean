import { animate, useMotionValue, useReducedMotion, useTransform, type MotionStyle } from "motion/react";
import { useEffect, useRef, useState } from "react";

const EDGE = 12;

const grow = { type: "spring", visualDuration: 0.6, bounce: 0.2 } as const;

/** One row of the card. Rows drop in one after another, and leave together at once. */
export const row = (order: number) => ({
  shut: { opacity: 0, y: -10, transition: { opacity: { duration: 0.07 }, y: { duration: 0.16 } } },
  open: {
    opacity: 1,
    y: 0,
    transition: {
      opacity: { duration: 0.18, delay: 0.11 + order * 0.04 },
      y: { type: "spring", visualDuration: 0.45, bounce: 0.25, delay: 0.11 + order * 0.04 },
    },
  },
}) as const;

/** The shadow of the open card. */
export const shade = {
  shut: { opacity: 0, transition: { duration: 0.16 } },
  open: { opacity: 1, transition: { duration: 0.26 } },
} as const;

/**
 * A pill in the menu bar that stretches into a card `width` wide. `--p` runs from 0 (pill) to 1
 * (card), and the styles of `.island` in globals.css place everything from it. `box` is for the pill
 * itself and `tap` for the button on it. What has `data-first` in the card gets the focus as it opens.
 */
export function useIsland(visible: boolean, width: number) {
  const calm = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ x: 0, w: width, pill: 0 });
  const root = useRef<HTMLDivElement>(null);
  const tap = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const p = useMotionValue(0);
  // Only a card lies over the other pills.
  const zIndex = useTransform(p, (v): number => (v > 0.01 ? 2 : 0));

  if (open && !visible) setOpen(false);

  useEffect(() => {
    const run = animate(p, open ? 1 : 0, calm ? { duration: 0 } : grow);
    return () => run.stop();
  }, [open, calm, p]);

  // The card opens around the pill's centre, but never past the edge of the screen.
  const measure = () => {
    const pill = root.current!.getBoundingClientRect();
    const room = document.documentElement.clientWidth;
    const w = Math.min(width, room - EDGE * 2);
    const left = Math.min(room - EDGE - w, Math.max(Math.min(EDGE, pill.x), pill.x + pill.width / 2 - w / 2));
    setPlace({ x: left - pill.x, w, pill: pill.width });
  };

  useEffect(() => {
    if (!open) {
      // Only after Escape, and only now: the pill can't take focus while the card is open.
      if (refocus.current) tap.current?.focus({ preventScroll: true });
      refocus.current = false;
      return;
    }
    root.current?.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // it would also close the project underneath
      refocus.current = true;
      setOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it only reads the page
  }, [open]);

  return {
    open,
    tap,
    show: () => {
      measure();
      setOpen(true);
    },
    hide: () => setOpen(false),
    box: {
      ref: root,
      style: {
        zIndex,
        "--p": p,
        "--x": `${place.x}px`,
        "--w": `${place.w}px`,
        ...(place.pill && { "--pill": `${place.pill}px` }),
      } as MotionStyle,
      initial: false,
      animate: open ? "open" : "shut",
      onBlur: (e: React.FocusEvent) => {
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      },
    },
  };
}
