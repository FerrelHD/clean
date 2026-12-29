"use client";

import type { MotionValue } from "motion/react";
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { cues } from "@/lib/timeline";
import { useOS } from "./os-provider";
import { Rolling } from "./rolling";

/** Depok seen from the middle of Jakarta: 6°24′ and 6°11′ south, as the crow flies. */
const KM = 24;

// The web around the eyes, 100 high and wide enough for the open card.
const web =
  "M50 52L296 111M50 52L125 115M50 52L80 116M50 52L50 115M50 52L20 116M50 52L-16 107M50 52L-16 68M50 52L-16 36M50 52L-16 -3M50 52L19 -16M50 52L50 -15M50 52L81 -16M50 52L128 -13M50 52L296 -7M60 54Q58 56 58 59M58 59Q55 59 54 61M54 61Q52 61 50 63M50 63Q48 61 46 61M46 61Q45 59 42 59M42 59Q42 56 40 54M40 54Q42 52 40 50M40 50Q42 48 42 45M42 45Q45 45 46 43M46 43Q48 43 50 42M50 42Q52 43 54 43M54 43Q55 45 58 45M58 45Q58 48 60 50M60 50Q58 52 60 54M69 57Q65 60 66 65M66 65Q60 66 59 71M59 71Q54 69 50 73M50 73Q46 69 41 71M41 71Q40 66 34 65M34 65Q35 60 31 57M31 57Q33 52 31 47M31 47Q35 44 34 39M34 39Q40 38 41 33M41 33Q46 35 50 31M50 31Q54 35 59 33M59 33Q60 38 66 39M66 39Q65 44 69 47M69 47Q67 52 69 57M81 59Q74 64 75 73M75 73Q67 74 64 82M64 82Q56 80 50 86M50 86Q44 80 36 82M36 82Q33 74 25 73M25 73Q26 64 19 59M19 59Q23 52 19 45M19 45Q26 40 25 31M25 31Q33 30 36 22M36 22Q44 24 50 18M50 18Q56 24 64 22M64 22Q67 30 75 31M75 31Q74 40 81 45M81 45Q77 52 81 59M95 63Q85 70 86 82M86 82Q74 84 70 96M70 96Q59 92 50 100M50 100Q41 92 30 96M30 96Q26 84 14 82M14 82Q15 70 5 63M5 63Q11 52 5 41M5 41Q15 34 14 22M14 22Q26 20 30 8M30 8Q41 12 50 4M50 4Q59 12 70 8M70 8Q74 20 86 22M86 22Q85 34 95 41M95 41Q89 52 95 63M110 66Q97 76 98 93M98 93Q82 95 77 111M77 111Q62 105 50 117M50 117Q38 105 23 111M23 111Q18 95 2 93M2 93Q3 76 -10 66M-10 66Q-2 52 -10 38M-10 38Q3 28 2 11M2 11Q18 9 23 -7M23 -7Q38 -1 50 -13M50 -13Q62 -1 77 -7M77 -7Q82 9 98 11M98 11Q97 28 110 38M110 38Q102 52 110 66M130 71Q112 83 114 106M114 106Q93 109 86 130M14 130Q7 109 -14 106M-14 -2Q7 -5 14 -26M86 -26Q93 -5 114 -2M114 -2Q112 21 130 33M130 33Q119 52 130 71M153 77Q130 93 133 121M133 -17Q130 11 153 27M153 27Q139 52 153 77M181 83Q151 103 155 140M155 -36Q151 1 181 21M181 21Q163 52 181 83M212 91Q176 116 180 161M180 -57Q176 -12 212 13M212 13Q189 52 212 91M247 99Q203 129 208 184M208 -80Q203 -25 247 5M247 5Q220 52 247 99M286 109Q233 145 239 210M239 -106Q233 -41 286 -5M286 -5Q253 52 286 109";
const eye = "M19 34.5C31 33.5 45 43 47.6 58.5 48.3 63.6 45.4 68 40.4 68.6 27 70 17.6 55.5 19 34.5Z";
const lens = "M23.4 39.4C32.6 39.6 41.6 47.4 43.8 58.8 44.4 62.4 42.8 64.4 39.8 64.6 30.4 64.8 23.2 54.6 23.4 39.4Z";

// The card is drawn in several places as it turns into other things, so they share this.
let winks = 0;
let counting = false;
const watchers = new Set<() => void>();
const watch = (cb: () => void) => {
  watchers.add(cb);
  return () => void watchers.delete(cb);
};
const tell = () => watchers.forEach((cb) => cb());
/** Blinks, and counts the distance again. */
export const wink = () => {
  if (counting) return;
  winks++;
  counting = true;
  tell();
  setTimeout(() => {
    counting = false;
    tell();
  }, 520);
};

/** Whether the scroll has reached the point where the card opens up. */
export function useOpenCard(beat: MotionValue<number>) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const check = (b: number) => setOpen(b >= cues.grow);
    check(beat.get());
    return beat.on("change", check);
  }, [beat]);
  return open;
}

/**
 * The friendly neighborhood card. Closed, it is a square close-up of the mask. Opened, the web
 * runs on to the right and the distance to Jakarta counts up on it. With `plain` only the red card
 * is left, on its way to becoming something else. `bare` is that same red card at the start, before
 * the web and the eyes are on it.
 */
export function Spidey({
  open,
  plain,
  bare,
  className = "",
}: {
  open: boolean;
  plain?: boolean;
  bare?: boolean;
  className?: string;
}) {
  const { t } = useOS();
  const id = useId();
  const blinks = useSyncExternalStore(watch, () => winks, () => 0);
  const again = useSyncExternalStore(watch, () => counting, () => false);
  return (
    <span className={`spidey ${className}`} data-open={open} data-plain={plain} data-bare={bare}>
      <svg viewBox="0 0 280 100" className="spidey-mask spidey-web">
        {/* Fainter where the text goes. */}
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="96" x2="150">
          <stop stopColor="#4d060b" stopOpacity=".7" />
          <stop offset="1" stopColor="#4d060b" stopOpacity=".16" />
        </linearGradient>
        <path d={web} fill="none" stroke={`url(#${id})`} strokeWidth="1.3" />
      </svg>
      <svg viewBox="0 0 280 100" className="spidey-mask">
        {["", "translate(100) scale(-1 1) "].map((side) => (
          <g key={side} transform={`${side}translate(-8 -9.5) scale(1.16)`}>
            <g key={blinks} className="spidey-eye" data-wink={blinks > 0}>
              <path d={eye} fill="#101013" />
              <path d={lens} fill="#fff" />
            </g>
          </g>
        ))}
      </svg>
      <span className="spidey-reading">
        <span>
          <Rolling text={String(open && !again ? KM : 0).padStart(2, "0")} /> km
        </span>
        <span>{t.southOf}</span>
      </span>
    </span>
  );
}
