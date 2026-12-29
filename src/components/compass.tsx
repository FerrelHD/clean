"use client";

import type { MotionValue } from "motion/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { site } from "@/data/site";
import { cues } from "@/lib/timeline";
import { useOS } from "./os-provider";
import { Rolling } from "./rolling";

/** Depok seen from the middle of Jakarta, and the way back. `turn` is the real bearing. */
const depok = { name: site.city, turn: 188, lat: "6°24′", long: "106°48′" };
const jakarta = { name: "Jakarta", turn: 8, lat: "6°11′", long: "106°50′" };

// The card is drawn in several places as it turns into other things, so they share this.
let turned = false;
const watchers = new Set<() => void>();
const watch = (cb: () => void) => {
  watchers.add(cb);
  return () => void watchers.delete(cb);
};
/** Points the compass back at Jakarta, or at Depok again. */
export const turnCompass = () => {
  turned = !turned;
  watchers.forEach((cb) => cb());
};

/** Whether the scroll has reached the point where the card opens up. */
export function useOpenCompass(beat: MotionValue<number>) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const check = (b: number) => setOpen(b >= cues.grow);
    check(beat.get());
    return beat.on("change", check);
  }, [beat]);
  return open;
}

/**
 * A compass that shows where Depok is. Closed, it is a small square with the needle up. Opened,
 * the needle swings south and the reading comes in next to it. With `plain` only the dark card is
 * left, on its way to becoming something else.
 */
export function Compass({ open, plain, className = "" }: { open: boolean; plain?: boolean; className?: string }) {
  const { t } = useOS();
  const back = useSyncExternalStore(watch, () => turned, () => false);
  const { name, turn, lat, long } = open && !back ? depok : jakarta;
  const [north, east, south, west] = t.compass;
  return (
    <span className={`compass ${className}`} data-open={open} data-plain={plain}>
      <svg viewBox="0 0 100 100" className="compass-dial" style={{ "--turn": `${turn}deg` } as React.CSSProperties}>
        <circle cx="50" cy="50" r="45" pathLength="36" strokeDasharray=".24 .76" strokeDashoffset=".12" stroke="#77777d" />
        <circle cx="50" cy="50" r="45" pathLength="4" strokeDasharray=".05 .95" strokeDashoffset=".025" stroke="#fff" />
        <text x="50" y="26">{north}</text>
        <text x="78" y="56">{east}</text>
        <text x="50" y="86">{south}</text>
        <text x="22" y="56">{west}</text>
        <g className="compass-needle">
          <path d="M50 30 58 51H42z" fill="#ff6a3d" />
          <path d="M50 70 58 51H42z" fill="#d6d6db" />
        </g>
      </svg>
      <span className="compass-reading">
        <span style={{ "--n": 0 } as React.CSSProperties}>{name}</span>
        <span style={{ "--n": 1 } as React.CSSProperties}>
          <Rolling text={`${String(turn).padStart(3, "0")}°`} /> {turn > 90 ? south : north}
        </span>
        <span style={{ "--n": 2 } as React.CSSProperties}>
          {lat} {south} {long} {east}
        </span>
      </span>
    </span>
  );
}
