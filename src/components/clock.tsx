"use client";

import { Moon, Sun, Sunrise, Sunset } from "lucide-react";
import type { MotionValue } from "motion/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { site } from "@/data/site";
import { cues } from "@/lib/timeline";
import { useNow, useOS } from "./os-provider";
import { Rolling } from "./rolling";

type Light = "dawn" | "day" | "dusk" | "night";
const lightAt = (hour: number): Light =>
  hour < 5 || hour >= 19 ? "night" : hour < 7 ? "dawn" : hour < 17 ? "day" : "dusk";
const icons = { dawn: Sunrise, day: Sun, dusk: Sunset, night: Moon };

const AHEAD = [0, 3, 6, 9, 12, 15, 18, 21]; // the hours in the strip, counted from now. Four show at a time.

// The card is drawn in several places as it turns into other things, so they share this.
let flipped = false;
const watchers = new Set<() => void>();
const watch = (cb: () => void) => {
  watchers.add(cb);
  return () => void watchers.delete(cb);
};
/** Looks at the sky twelve hours from now, or back at the current one. */
export const flipSky = () => {
  flipped = !flipped;
  watchers.forEach((cb) => cb());
};

/** Whether the scroll has reached the point where the card opens up. */
export function useOpenSky(beat: MotionValue<number>) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const check = (b: number) => setOpen(b >= cues.grow);
    check(beat.get());
    return beat.on("change", check);
  }, [beat]);
  return open;
}

/**
 * The sky over Depok. Closed, it waits at five in the morning. Opened, it moves on to the real
 * local time and unfolds like a weather widget, with the hours ahead in a strip. With
 * `plain` only the sky is left, on its way to becoming something else.
 */
export function Clock({ open, plain, className = "" }: { open: boolean; plain?: boolean; className?: string }) {
  const { t } = useOS();
  const now = useNow();
  const far = useSyncExternalStore(watch, () => flipped, () => false);
  const local = now
    ? new Intl.DateTimeFormat("en", {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone: site.timeZone,
      }).format(now)
    : "12:00";
  const hour = parseInt(local);
  const shown = open ? (hour + (far ? 12 : 0)) % 24 : 5;
  const time = `${String(shown).padStart(2, "0")}:${open ? local.slice(3) : "00"}`;
  const light = lightAt(shown);
  return (
    <span className={`sky ${className}`} data-light={light} data-open={open} data-far={far} data-plain={plain}>
      <i className="sky-day" />
      <i className="sky-glow" />
      <i className="sky-stars" />
      <i className="sky-stars" data-late />
      <i className="sky-cloud" />
      <i className="sky-cloud" data-late />
      <i className="sky-comet" />
      <span className="sky-now">
        <span className="sky-place">
          {site.city}
          <svg viewBox="0 0 24 24">
            <path d="M21.500 2.500 2.800 10.300c-1 .4-.9 1.800.1 2.100l7.300 1.900 1.900 7.300c.3 1 1.700 1.100 2.100.1z" fill="currentColor" />
          </svg>
        </span>
        <span className="sky-word">{t.light[light]}</span>
        <svg viewBox="0 0 24 24" className="sky-sun">
          <circle cx="12" cy="12" r="5.200" fill="#ffd84d" />
          <path
            d="M12 1.600v2.600M12 19.800v2.600M1.600 12h2.600M19.800 12h2.600M4.650 4.650l1.840 1.840M17.510 17.510l1.840 1.840M4.650 19.350l1.840-1.840M17.510 6.490l1.840-1.840"
            stroke="#ffd84d"
            strokeWidth="2.100"
            strokeLinecap="round"
          />
        </svg>
        <svg viewBox="0 0 24 24" className="sky-moon">
          <path d="M20.500 14.600A9 9 0 0 1 9.400 3.500a9 9 0 1 0 11.100 11.100z" fill="#fff3c9" />
          <circle cx="8.800" cy="13.600" r="1.300" fill="#e2d19a" />
          <circle cx="13" cy="17.400" r=".9" fill="#e2d19a" />
        </svg>
        <span className="sky-time">
          <Rolling text={time} />
        </span>
      </span>
      <span className="sky-hours">
        <span className="sky-strip">
          {AHEAD.map((ahead, i) => {
            const h = (hour + ahead) % 24;
            const Icon = icons[lightAt(h)];
            return (
              <span key={ahead} className="sky-hour" style={{ "--n": i % 4 } as React.CSSProperties}>
                <span>{ahead ? String(h).padStart(2, "0") : t.nowShort}</span>
                <Icon strokeWidth={2.4} />
              </span>
            );
          })}
        </span>
      </span>
    </span>
  );
}
