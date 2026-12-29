"use client";

import { LocateFixed, X } from "lucide-react";
import type { Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { useOS } from "./os-provider";

const PERMATA_DEPOK = {
  name: "Permata Depok Regency",
  coords: [106.815, -6.425] as [number, number],
  widgetZoom: 15.0,
  fullZoom: 15.8,
  pitch: 50,
  bearing: -18,
};

const LIGHT_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const DARK_STYLE = "https://tiles.openfreemap.org/styles/dark";

/** Ground-plane perspective blue location dot (oval halo + smooth pulse, matching Apple / farhanfym). */
function createBluePin() {
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:relative;width:24px;height:24px;display:grid;place-items:center;pointer-events:none;";

  const halo = document.createElement("span");
  halo.style.cssText =
    "position:absolute;width:64px;height:64px;border-radius:9999px;background:rgba(10,132,255,0.2);transform:scaleY(0.66);";

  const pulse = document.createElement("span");
  pulse.style.cssText =
    "position:absolute;width:44px;height:44px;border-radius:9999px;background:rgba(10,132,255,0.34);transform:scaleY(0.66);";
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    pulse.animate(
      { transform: ["scale(0.6, 0.4)", "scale(1.7, 1.12)"], opacity: [1, 0] },
      { duration: 2600, iterations: Infinity, easing: "cubic-bezier(0, 0, 0.2, 1)" },
    );

  const dot = document.createElement("span");
  dot.style.cssText =
    "position:relative;width:20px;height:20px;border-radius:9999px;background:#0a84ff;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.32);";

  wrap.append(halo, pulse, dot);
  return wrap;
}

function ensure3DBuildings(map: MapLibreMap, isDark: boolean) {
  const style = map.getStyle();
  if (!style?.layers || !style.sources) return;
  if (style.layers.some((l) => l.type === "fill-extrusion")) return;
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
          "fill-extrusion-height": ["coalesce", ["get", "render_height"], ["get", "height"], 11],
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
  onExpand,
  onClose,
}: {
  mode: "widget" | "full";
  onExpand?: () => void;
  onClose?: () => void;
}) {
  const { t, dark } = useOS();
  const container = useRef<HTMLDivElement>(null);
  const needle = useRef<SVGSVGElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const darkRef = useRef(dark);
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
        // The bundler hides where the package lives, so the map can't find its worker by itself.
        maplibregl.setWorkerUrl(
          new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href,
        );
        const map = new maplibregl.Map({
          container: container.current,
          style: darkRef.current ? DARK_STYLE : LIGHT_STYLE,
          center: PERMATA_DEPOK.coords,
          zoom: mode === "widget" ? PERMATA_DEPOK.widgetZoom : PERMATA_DEPOK.fullZoom,
          pitch: PERMATA_DEPOK.pitch,
          bearing: PERMATA_DEPOK.bearing,
          interactive: mode === "full",
          attributionControl: mode === "full" ? { compact: true } : false,
        });
        mapRef.current = map;

        const syncNeedle = () => {
          if (needle.current) {
            needle.current.style.transform = `rotate(${(-map.getBearing()).toFixed(1)}deg)`;
          }
        };
        syncNeedle();

        map.on("style.load", () => {
          ensure3DBuildings(map, darkRef.current);
        });
        if (mode === "full") {
          map.on("rotate", syncNeedle);
        }

        new maplibregl.Marker({ element: createBluePin() }).setLngLat(PERMATA_DEPOK.coords).addTo(map);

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

  const prevDark = useRef(dark);
  useEffect(() => {
    if (prevDark.current === dark) return;
    prevDark.current = dark;
    mapRef.current?.setStyle(dark ? DARK_STYLE : LIGHT_STYLE);
  }, [dark]);

  const resetNorth = useCallback(() => {
    mapRef.current?.easeTo({ bearing: 0, pitch: PERMATA_DEPOK.pitch, duration: 500 });
  }, []);

  const recenter = useCallback(() => {
    mapRef.current?.flyTo({
      center: PERMATA_DEPOK.coords,
      zoom: PERMATA_DEPOK.fullZoom,
      pitch: PERMATA_DEPOK.pitch,
      bearing: PERMATA_DEPOK.bearing,
      duration: 850,
    });
  }, []);

  const toolBtn =
    "glass grid size-11 place-items-center rounded-full text-ink shadow-md transition-transform hover:scale-105 active:scale-95";

  if (failed) {
    return (
      <div className="flex size-full flex-col items-center justify-center gap-2 bg-[#eef2f3] p-4 text-center text-xs text-soft dark:bg-[#141a26]">
        <span className="font-semibold text-ink">{PERMATA_DEPOK.name}</span>
        <a
          href={`https://maps.google.com/?q=${PERMATA_DEPOK.coords[1]},${PERMATA_DEPOK.coords[0]}`}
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
      onPointerDown={mode === "full" ? (e) => e.stopPropagation() : undefined}
      className={`relative size-full overflow-hidden bg-[#eef2f3] dark:bg-[#141a26] ${
        mode === "full" ? "cursor-grab active:cursor-grabbing" : ""
      }`}
    >
      <div
        ref={container}
        className="size-full [&_.maplibregl-ctrl-attrib]:text-[9px] [&_.maplibregl-ctrl-attrib]:opacity-65"
      />

      {/* Top-left floating glass location pill */}
      <h2
        className={`glass pointer-events-none absolute z-10 rounded-full font-semibold text-ink shadow-sm ${
          mode === "widget" ? "top-3 left-3 px-3 py-1 text-xs" : "top-4 left-4 px-4 py-2 text-sm"
        }`}
      >
        {mode === "widget" ? site.city : PERMATA_DEPOK.name}
      </h2>

      {/* Widget mode: full-card click target to expand cleanly like farhanfym.my.id */}
      {mode === "widget" && onExpand && (
        <button
          type="button"
          onClick={onExpand}
          aria-label={`${t.expandMap}: ${PERMATA_DEPOK.name}`}
          data-cursor={t.cursor.open}
          className="absolute inset-0 z-10 rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
        />
      )}

      {/* Full mode: minimalist floating glass Close (top-right) + Compass & Locate (bottom-right) */}
      {mode === "full" && (
        <>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={`${t.close} ${t.maps}`}
              className={`${toolBtn} absolute top-4 right-4 z-10`}
            >
              <X className="size-5" />
            </button>
          )}
          <div className="absolute right-4 bottom-8 z-10 flex flex-col gap-3">
            <button
              type="button"
              onClick={resetNorth}
              aria-label={t.resetNorth}
              title={t.resetNorth}
              className={toolBtn}
            >
              <svg
                ref={needle}
                viewBox="0 0 24 24"
                aria-hidden
                className="size-6 transition-transform duration-75"
              >
                <polygon points="12,3 15,12 9,12" fill="#ff3b30" />
                <polygon points="12,21 15,12 9,12" fill="currentColor" opacity="0.45" />
                <circle cx="12" cy="12" r="1.4" fill="currentColor" />
              </svg>
            </button>
            <button
              type="button"
              onClick={recenter}
              aria-label={t.recenter}
              title={t.recenter}
              className={toolBtn}
            >
              <LocateFixed className="size-5" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
