import { motion, motionValue, type MotionValue } from "motion/react";
import type { ReactNode } from "react";

/** Where the front starts, as a share of the folder's height. */
export const FRONT = 0.164;

/**
 * Whether the project cards may come out, 0 or 1. Scrolled fast, the folder opens while it is still
 * on its way and hidden, and they would fly unseen and then just be there. Set by window-morph.tsx.
 */
export const cardsFree = motionValue(0);

/** Where the 3 preview cards fan out when the closed folder is hovered (offsets in card size %). */
export const cardPeeks = [
  { x: "-58%", y: "-68%", r: -9, scale: 1 },
  { x: "2%", y: "-86%", r: 2, scale: 1.04 },
  { x: "58%", y: "-70%", r: 8, scale: 1 },
] as const;

/**
 * How the project cards burst out of the open folder: a loose pile over its mouth. Offsets from
 * where they come out, in card widths and heights, then their tilt and size.
 */
export const cardFlights = [
  { x: -1.15, y: -0.61, r: -17, s: 1 },
  { x: -0.84, y: -1.38, r: 15, s: 0.92 },
  { x: -0.39, y: -1.78, r: -19, s: 1.04 },
  { x: 0.21, y: -1.66, r: 11, s: 1.1 },
  { x: 0.74, y: -1.35, r: 2, s: 0.95 },
  { x: 1.09, y: -0.58, r: 13, s: 1.02 },
];
/** Phones are narrow, so there the pile is too. */
export const PHONE_SPREAD = 0.7;
/** The highest a card may go, as a share of the stage, to stay clear of the menu on low screens. */
export const CARD_RISE = 0.31;

/** Fills its parent, in percentages, so it can be stretched while it turns into a window. */
export function FolderArt({
  lid,
  children,
}: {
  lid: MotionValue<number> | number;
  children?: ReactNode;
}) {
  return (
    <span className="absolute inset-0 block">
      <span className="absolute top-0 left-0 z-0 h-[24%] w-[36%] rounded-t-2xl bg-[#3b9fe0]" />
      <span className="absolute inset-x-0 top-[10.4%] bottom-0 z-0 rounded-tr-2xl rounded-b-2xl bg-[#3b9fe0]" />
      {children}
      <span className="absolute inset-x-0 bottom-0 z-2 [perspective:1100px]" style={{ top: `${FRONT * 100}%` }}>
        <motion.span
          style={{ rotateX: lid, originY: 1 }}
          className="block h-full rounded-2xl bg-linear-to-b from-[#8fd3fb] to-[#5fb9f3] shadow-[0_-3px_12px_rgb(0_60_120/.18)] will-change-transform"
        />
      </span>
    </span>
  );
}
