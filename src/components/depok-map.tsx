"use client";

import { LocateFixed, Maximize2, Minus, Plus } from "lucide-react";
import type { Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { useOS } from "./os-provider";

export type MapSpot = {
  id: string;
  label: string;
  coords: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
};

export const mapSpots: MapSpot[] = [
  { id: "depok", label: "Depok", coords: [106.8271, -6.3686], zoom: 15.2, pitch: 48, bearing: -16 },
  { id: "gunadarma", label: "Gunadarma", coords: [106.8331, -6.3686], zoom: 16.2, pitch: 54, bearing: 18 },
  { id: "jakarta", label: "Jakarta", coords: [106.8272, -6.1754], zoom: 14.6, pitch: 50, bearing: -20 },
];

const DEPOK = mapSpots[0];
const LIGHT_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const DARK_STYLE = "https://tiles.openfreemap.org/styles/dark";

function createBluePin() {
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:relative;width:22px;height:22px;display:grid;place-items:center;";

  const pulse = document.createElement("span");
  pulse.style.cssText =
    "position:absolute;inset:-8px;border-radius:9999px;background:rgba(10,132,255,0.28);animation:ping 2.2s cubic-bezier(0,0,0.2,1) infinite;";

  const halo = document.createElement("span");
  halo.style.cssText =
    "position:absolute;inset:0;border-radius:9999px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,0.28);";

  const dot = document.createElement("span");
  dot.style.cssText =
    "position:relative;width:14px;height:14px;border-radius:9999px;background:#0a84ff;";

  wrap.append(pulse, halo, dot);
  return wrap;
}

function ensure3DBuildings(map: MapLibreMap, isDark: boolean) {
  const style = map.getStyle();
  if (!style?.layers || !style.sources) return;
  const hasExtrusion = style.layers.some((l) => l.type === "fill-extrusion");
  if (hasExtrusion) return;
  const vectorSource = Object.entries(style.sources).find(([, s]) => s.type === "vector")?.[0];
  if (!vectorSource) return;

  const firstSymbol = style.layers.find((l) => l.type === "symbol")?.id;
  try {
    map.addLayer(
      {
        id: "buildings-3d",
        source: vectorSource,
        "source-layer": "building",
        type: "fill-extrusion",
        minzoom: 14.2,
        paint: {
          "fill-extrusion-color": isDark ? "#283244" : "#d9d4c7",
          "fill-extrusion-height": ["coalesce", ["get", "render_height"], ["get", "height"], 12],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-opacity": isDark ? 0.78 : 0.72,
        },
      },
      firstSymbol,
    );
  } catch {
    // Source may not expose a building layer on custom styles; ignore cleanly.
  }
}

export function MapCanvas({
  mode,
  spot = DEPOK,
  onExpand,
}: {
  mode: "widget" | "full";
  spot?: MapSpot;
  onExpand?: () => void;
}) {
  const { t, dark } = useOS();
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const darkRef = useRef(dark);
  const [is3D, setIs3D] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    darkRef.current = dark;
  }, [dark]);

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    let alive = true;
    let observer: ResizeObserver | null = null;

    import("maplibre-gl")
      .then((maplibregl) => {
        if (!alive || !container.current) return;
        const map = new maplibregl.Map({
          container: container.current,
          style: darkRef.current ? DARK_STYLE : LIGHT_STYLE,
          center: DEPOK.coords,
          zoom: mode === "widget" ? 14.6 : DEPOK.zoom,
          pitch: DEPOK.pitch,
          bearing: DEPOK.bearing,
          scrollZoom: mode === "full",
          attributionControl: { compact: true },
        });
        mapRef.current = map;

        map.on("style.load", () => {
          ensure3DBuildings(map, darkRef.current);
        });

        new maplibregl.Marker({ element: createBluePin() }).setLngLat(DEPOK.coords).addTo(map);

        observer = new ResizeObserver(() => map.resize());
        observer.observe(container.current);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });

    return () => {
      alive = false;
      observer?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [mode]);

  // Sync light/dark basemap style when theme toggles.
  const prevDark = useRef(dark);
  useEffect(() => {
    if (prevDark.current === dark) return;
    prevDark.current = dark;
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(dark ? DARK_STYLE : LIGHT_STYLE);
  }, [dark]);

  // Fly smoothly when landmark changes in expanded mode.
  const prevSpotId = useRef(spot.id);
  useEffect(() => {
    if (prevSpotId.current === spot.id) return;
    prevSpotId.current = spot.id;
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: spot.coords,
      zoom: spot.zoom,
      pitch: is3D ? spot.pitch : 0,
      bearing: spot.bearing,
      duration: 1100,
    });
  }, [spot, is3D]);

  const zoomBy = useCallback((delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ zoom: map.getZoom() + delta, duration: 240 });
  }, []);

  const recenter = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: spot.coords,
      zoom: mode === "widget" ? 14.6 : spot.zoom,
      pitch: is3D ? spot.pitch : 0,
      bearing: spot.bearing,
      duration: 800,
    });
  }, [mode, spot, is3D]);

  const toggle3D = useCallback(() => {
    setIs3D((prev) => {
      const next = !prev;
      mapRef.current?.easeTo({ pitch: next ? spot.pitch : 0, duration: 360 });
      return next;
    });
  }, [spot.pitch]);

  const btn =
    "glass grid size-7 place-items-center rounded-full text-ink shadow-xs transition-transform hover:scale-105 active:scale-95";

  if (failed) {
    return (
      <div className="flex size-full flex-col items-center justify-center gap-2 bg-[#efe9d8] p-4 text-center text-xs text-soft dark:bg-[#232a36]">
        <span className="font-semibold text-ink">{site.city}</span>
        <a
          href="https://maps.google.com/?q=-6.3686,106.8271"
          target="_blank"
          rel="noopener"
          className="font-medium text-accent-ink hover:underline"
        >
          {t.openInMaps}
        </a>
      </div>
    );
  }

  return (
    <div
      data-lenis-prevent={mode === "full" ? "" : undefined}
      onPointerDown={(e) => e.stopPropagation()}
      className="relative size-full overflow-hidden bg-[#ebe7db] dark:bg-[#191f2a]"
    >
      <div ref={container} className="size-full [&_.maplibregl-ctrl-attrib]:text-[9px] [&_.maplibregl-ctrl-attrib]:opacity-65" />

      {mode === "widget" && (
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-2">
          <h2 className="glass rounded-full px-2.5 py-1 text-xs font-semibold">{site.city}</h2>
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              aria-label={t.expandMap}
              title={t.expandMap}
              data-cursor={t.cursor.open}
              className={`${btn} pointer-events-auto`}
            >
              <Maximize2 className="size-3.5" />
            </button>
          )}
        </div>
      )}

      <div
        className={`pointer-events-auto absolute z-10 flex flex-col gap-1.5 ${
          mode === "widget" ? "right-2.5 bottom-7" : "right-4 bottom-8"
        }`}
      >
        {mode === "full" && (
          <button
            type="button"
            onClick={toggle3D}
            aria-pressed={is3D}
            className="glass grid h-8 w-8 place-items-center rounded-full text-[11px] font-bold text-ink shadow-xs transition-transform hover:scale-105 active:scale-95"
          >
            {is3D ? "3D" : "2D"}
          </button>
        )}
        <button
          type="button"
          onClick={recenter}
          aria-label={t.recenter}
          title={t.recenter}
          className={mode === "full" ? `${btn} size-8!` : btn}
        >
          <LocateFixed className="size-3.5" />
        </button>
        <div className="glass flex flex-col overflow-hidden rounded-full shadow-xs">
          <button
            type="button"
            onClick={() => zoomBy(1)}
            aria-label={t.zoomIn}
            className={`grid place-items-center text-ink transition-colors hover:bg-ink/8 ${
              mode === "full" ? "size-8" : "size-7"
            }`}
          >
            <Plus className="size-3.5" />
          </button>
          <span className="h-px bg-line" />
          <button
            type="button"
            onClick={() => zoomBy(-1)}
            aria-label={t.zoomOut}
            className={`grid place-items-center text-ink transition-colors hover:bg-ink/8 ${
              mode === "full" ? "size-8" : "size-7"
            }`}
          >
            <Minus className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
