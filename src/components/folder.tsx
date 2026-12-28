import { motion, type MotionValue } from "motion/react";

/** Where the front starts, as a share of the folder's height. */
export const FRONT = 0.164;

/** Where the project cards rest around the open folder, as shares of the stage, and their tilt. */
export const cardFlights = [
  { x: -0.36, y: -0.02, r: 9 },
  { x: -0.29, y: -0.29, r: -13 },
  { x: -0.1, y: -0.36, r: 6 },
  { x: 0.1, y: -0.33, r: -6 },
  { x: 0.29, y: -0.3, r: 14 },
  { x: 0.36, y: -0.03, r: -9 },
];

/** Fills its parent, in percentages, so it can be stretched while it turns into a window. */
export function FolderArt({ lid }: { lid: MotionValue<number> | number }) {
  return (
    <span className="absolute inset-0 block">
      <span className="absolute top-0 left-0 h-[24%] w-[36%] rounded-t-2xl bg-[#3b9fe0]" />
      <span className="absolute inset-x-0 top-[10.4%] bottom-0 rounded-tr-2xl rounded-b-2xl bg-[#3b9fe0]" />
      <span className="absolute inset-x-0 bottom-0 [perspective:700px]" style={{ top: `${FRONT * 100}%` }}>
        <motion.span
          style={{ rotateX: lid, originY: 1 }}
          className="block h-full rounded-2xl bg-linear-to-b from-[#8fd3fb] to-[#5fb9f3] shadow-[0_-3px_12px_rgb(0_60_120/.18)]"
        />
      </span>
    </span>
  );
}
