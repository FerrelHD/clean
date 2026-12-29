"use client";

import { MapCanvas } from "../depok-map";
import { useOS } from "../os-provider";

export function Maps() {
  const { t, minimizeApp } = useOS();
  return (
    <section
      aria-label={t.maps}
      className="size-full overflow-hidden rounded-3xl bg-panel shadow-window"
    >
      <MapCanvas mode="full" onClose={() => minimizeApp("maps")} />
    </section>
  );
}
