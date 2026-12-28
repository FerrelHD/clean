"use client";

import { Moon, Sun } from "lucide-react";
import { site } from "@/data/site";
import { useNow } from "./os-provider";

const isDay = (hour: number) => hour >= 6 && hour < 18;

/** Real local time in Depok, with the next few hours of day and night. */
export function Clock({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  const now = useNow();
  const time = now
    ? new Intl.DateTimeFormat("en", {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone: site.timeZone,
      }).format(now)
    : "12:00";
  const hour = parseInt(time);
  return (
    <span
      className={`flex items-center gap-[.14em] overflow-hidden bg-linear-to-b px-[.16em] font-semibold tracking-normal text-white shadow-lg ${isDay(hour) ? "from-[#1c62c4] to-[#6aaef0]" : "from-[#111a3c] to-[#3a4f8f]"} ${className}`}
      style={style}
    >
      <span className="w-[1.04em] shrink-0 whitespace-nowrap">
        <span className="block text-[.18em] leading-tight font-semibold">{site.city}</span>
        <span className="block text-[.37em] leading-tight font-medium tabular-nums">{time}</span>
        <span className="block text-[.15em] leading-tight font-medium opacity-90">GMT+7</span>
      </span>
      {[1, 2, 3, 4, 5].map((i) => {
        const h = (hour + i) % 24;
        const Icon = isDay(h) ? Sun : Moon;
        return (
          <span key={i} className="flex w-[.36em] shrink-0 flex-col items-center gap-[.07em]">
            <span className="text-[.16em] leading-none font-semibold tabular-nums">
              {String(h).padStart(2, "0")}
            </span>
            <Icon className="size-[.27em] fill-[#ffe08a] text-[#ffe08a]" />
          </span>
        );
      })}
    </span>
  );
}
