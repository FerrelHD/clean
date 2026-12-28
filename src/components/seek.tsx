"use client";

import { useEffect, useState } from "react";
import { useOS } from "./os-provider";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Where the song is, and a bar to drag it somewhere else. `live` is false while it can't be seen. */
export function Seek({ live = true, className = "" }: { live?: boolean; className?: string }) {
  const { t, music } = useOS();
  const [now, setNow] = useState<{ at: number; total: number | null }>({ at: 0, total: null });

  useEffect(() => {
    if (!live) return;
    const read = () => {
      const next = { at: music.elapsed(), total: music.length() };
      setNow((old) => (old.at === next.at && old.total === next.total ? old : next));
    };
    const first = requestAnimationFrame(read);
    const id = setInterval(read, 100);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(id);
    };
  }, [live, music]);

  const { at, total } = now;
  const seek = (to: number) => {
    if (total === null) return;
    const next = Math.min(total, Math.max(0, to));
    music.seek(next);
    setNow({ at: next, total });
  };

  return (
    <div className={`flex items-center text-xs font-medium text-soft tabular-nums ${className}`}>
      <span className="w-[46px] shrink-0 text-center">{clock(at)}</span>
      <input
        type="range"
        className="seek h-10 min-w-0 flex-1"
        min={0}
        max={total ?? 1}
        step="any"
        value={total === null ? 0 : at}
        disabled={total === null}
        aria-label={t.position}
        aria-valuetext={clock(at)}
        data-cursor={total === null ? undefined : t.cursor.drag}
        style={{ "--done": `${total ? (at / total) * 100 : 0}%` } as React.CSSProperties}
        onChange={(e) => seek(Number(e.target.value))}
        onKeyDown={(e) => {
          const by = { ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2 }[e.key];
          if (!by) return;
          e.preventDefault();
          e.stopPropagation();
          seek(at + by);
        }}
      />
      <span className="w-[46px] shrink-0 text-center">{total === null ? "-:--" : clock(total)}</span>
    </div>
  );
}
