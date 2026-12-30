import { motion, motionValue, useMotionValue, useReducedMotion, type MotionValue } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { holdPage } from "@/lib/smooth-scroll";
import { cues, scrollAt } from "@/lib/timeline";

/** Where the front starts, as a share of the folder's height. */
export const FRONT = 0.164;

/**
 * Whether the project cards may come out, 0 or 1. Scrolled fast, the folder opens while it is still
 * on its way and hidden, and they would fly unseen and then just be there. Set by window-morph.tsx.
 */
export const cardsFree = motionValue(0);

/** 1 once the window is away in its folder, so the list in it starts afresh. Set by window-morph.tsx. */
export const packed = motionValue(0);

/**
 * Where the folder is: on its way down the page, standing there, or on its way back from being the
 * window. Set by window-morph.tsx.
 */
export const folderAt = motionValue<"" | "coming" | "here" | "back">("");

/** Milliseconds the cards get to come out before the folder may turn into the window. */
const BURST = 460;
/** The same on small screens, where the page is held meanwhile. They fly on from wherever they are. */
const PHONE_BURST = 280;
/** How far down again, in beats, reopens a folder the window went back into. */
const AGAIN = 0.04;

/**
 * The scroll as the scenes see it, and the beat for everything that opens along with the folder:
 * its front, the cards, the wallpaper.
 *
 * One swipe can pass both the folder opening and the window. The scenes then wait at the folder
 * until its cards are out, or there would be nothing to fly into the window. On small screens the
 * page waits too, or the window would open with its list half gone by.
 * The other way, on large screens, the window goes back into a closed folder in one go, so from
 * there up the folder stays closed, until you scroll down again.
 */
export function usePacedBeats(beat: MotionValue<number>, wide: boolean) {
  const calm = useReducedMotion(); // it runs outside the page's MotionConfig
  const paced = useMotionValue(0);
  const folder = useMotionValue(0);
  useEffect(() => {
    const burst = wide ? BURST : PHONE_BURST;
    let last = beat.get();
    let shut = false;
    let lowest = 0; // since it shut
    let opened = 0; // when the cards were let out
    let timer: ReturnType<typeof setTimeout> | undefined;
    let letGo: (() => void) | undefined;
    const check = () => {
      clearTimeout(timer);
      const b = beat.get();
      const now = performance.now();
      const passing = b >= cues.desk && b < cues.chat && last >= cues.folder && last < cues.desk;
      const wait = !calm && passing && folderAt.get() !== "back" && !(opened && now - opened >= burst);
      const at = wait ? cues.desk - 0.001 : b;
      if (wait && !wide) letGo ??= holdPage(scrollAt(cues.desk) + 1);
      else if (!wait) letGo = letGo?.() as undefined;

      if (at >= cues.desk || at < cues.open) shut = false;
      else if (wide && !calm && last >= cues.desk) [shut, lowest] = [true, at];
      else if (shut) {
        lowest = Math.min(lowest, at);
        if (folderAt.get() === "here" && at > lowest + AGAIN) shut = false;
      }
      last = at;
      const open = !shut && at >= cues.open && at < cues.desk && folderAt.get() === "here";
      opened = open ? opened || now : 0;
      if (wait && opened) timer = setTimeout(check, burst - (now - opened) + 1);
      // Still on its way, it would open with nothing in it: the cards wait until it stands.
      const early = at < cues.desk && folderAt.get() !== "here" && folderAt.get() !== "back";
      folder.set(shut || early ? Math.min(at, cues.folder) : at);
      paced.set(at);
    };
    check();
    const stops = [beat.on("change", check), folderAt.on("change", check)];
    return () => {
      clearTimeout(timer);
      letGo?.();
      stops.forEach((stop) => stop());
    };
  }, [beat, wide, calm, paced, folder]);
  return [paced, folder] as const;
}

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
const cardFlights = [
  { x: -1.15, y: -0.61, r: -17, s: 1 },
  { x: -0.84, y: -1.38, r: 15, s: 0.92 },
  { x: -0.39, y: -1.78, r: -19, s: 1.04 },
  { x: 0.21, y: -1.66, r: 11, s: 1.1 },
  { x: 0.74, y: -1.35, r: 2, s: 0.95 },
  { x: 1.09, y: -0.58, r: 13, s: 1.02 },
];
/** On small screens there are fewer, loose from each other in the space above the folder. */
const phoneFlights = [
  { x: -0.58, y: -3.55, r: -8, s: 1 },
  { x: 0.6, y: -3, r: 7, s: 1 },
  { x: -0.66, y: -2.15, r: 6, s: 0.95 },
  { x: 0.56, y: -1.65, r: -9, s: 1 },
];
/** `rise` is the highest a card may go, as a share of the stage, to stay clear of the menu on low screens. */
export const flightsOf = (wide: boolean) =>
  wide ? { flights: cardFlights, rise: 0.31 } : { flights: phoneFlights, rise: 0.42 };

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
      <span className="absolute inset-x-0 bottom-0 z-2 block" style={{ top: `${FRONT * 100}%` }}>
        <FolderFront lid={lid} />
      </span>
    </span>
  );
}

/** The front on its own, filling its parent. It leans forward by `lid` degrees. */
export function FolderFront({ lid }: { lid: MotionValue<number> | number }) {
  return (
    <span className="block size-full [perspective:1100px]">
      <motion.span
        style={{ rotateX: lid, originY: 1 }}
        className="block h-full rounded-2xl bg-linear-to-b from-[#8fd3fb] to-[#5fb9f3] shadow-[0_-3px_12px_rgb(0_60_120/.18)] will-change-transform"
      />
    </span>
  );
}
