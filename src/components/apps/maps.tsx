"use client";

import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { MapCanvas, mapSpots } from "../depok-map";
import { useOS } from "../os-provider";
import { AppWindow } from "./window";

export function Maps() {
  const { t } = useOS();
  const [spot, setSpot] = useState(mapSpots[0]);
  const [lng, lat] = spot.coords;
  const externalUrl = `https://maps.google.com/?q=${lat},${lng}`;

  return (
    <AppWindow
      title={t.maps}
      action={
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener"
          data-cursor={t.cursor.open}
          className="inline-flex items-center gap-1 rounded-full bg-side px-3 py-1.5 text-xs font-medium text-ink shadow-[inset_0_0_0_1px_var(--line)] transition-colors hover:bg-ink/6"
        >
          {t.openInMaps}
          <ArrowUpRight className="size-3.5" />
        </a>
      }
    >
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <MapCanvas mode="full" spot={spot} />

        {/* Quick-jump landmarks */}
        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 flex flex-wrap items-center gap-1.5 pr-12">
          {mapSpots.map((item) => {
            const active = item.id === spot.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSpot(item)}
                className={`pointer-events-auto rounded-full px-3 py-1.5 text-xs font-medium shadow-xs transition-all ${
                  active
                    ? "bg-accent text-white"
                    : "glass text-ink hover:bg-panel/90"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </AppWindow>
  );
}
