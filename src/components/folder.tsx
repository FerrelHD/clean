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

/** Where the project cards rest around the open folder, as shares of the stage, and their tilt. */
export const cardFlights = [
  { x: -0.36, y: 0.14, r: -8 },
  { x: -0.32, y: -0.14, r: 9 },
  { x: -0.12, y: -0.25, r: -6 },
  { x: 0.12, y: -0.23, r: 6 },
  { x: 0.32, y: -0.13, r: -10 },
  { x: 0.36, y: 0.15, r: 8 },
];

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
