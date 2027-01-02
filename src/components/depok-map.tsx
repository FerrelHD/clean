"use client";

import { LocateFixed, X } from "lucide-react";
import type { LayerSpecification, Map as MapLibreMap, StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { afterBoot } from "@/lib/timeline";
import { useWide } from "@/lib/use-wide";
import { useOS } from "./os-provider";

const PERMATA_DEPOK = {
  name: "Permata Depok Regency",
  coords: [106.815, -6.425] as [number, number],
  fullZoom: 17,
  /** Of the pictures in the widget on small screens, which are 192px high there. */
  stillZoom: 15.6,
  pitch: 50,
  bearing: -18,
};

const STYLE = "https://tiles.openfreemap.org/styles/liberty";

const palettes = {
  light: {
    land: "#f6f2ea",
    green: "#cfe8b9",
    water: "#9bd3f3",
    area: "#efe9dd",
    road: "#ffffff",
    main: "#fdeebf",
    edge: "#e2dacb",
    building: "#ebe3d5",
    text: "#5d5a55",
    halo: "#ffffff",
  },
  dark: {
    land: "#22252c",
    green: "#26392e",
    water: "#1c4360",
    area: "#282b33",
    road: "#3d424d",
    main: "#5a5444",
    edge: "#1b1d23",
    building: "#343944",
    text: "#b9bdc7",
    halo: "#1b1d23",
  },
};

/** Recolours the street map to soft Apple Maps tones, and leaves out what only adds noise. */
function soften(style: StyleSpecification, dark: boolean): StyleSpecification {
  const c = dark ? palettes.dark : palettes.light;
  const layers = style.layers.flatMap((layer): LayerSpecification[] => {
    const { id } = layer;
    if (/^(poi|natural_earth|boundary|highway-shield|road_shield)|arrow|pattern|hatching|wetland|outline/.test(id)) return [];
    if (layer.type === "background") return [{ ...layer, paint: { "background-color": c.land } }];
    if (layer.type === "fill-extrusion")
      return [
        {
          ...layer,
          paint: {
            ...layer.paint,
            "fill-extrusion-color": c.building,
            // Many houses here have no height in the data, and would lie flat.
            "fill-extrusion-height": ["max", ["coalesce", ["get", "render_height"], 0], 6],
            "fill-extrusion-opacity": 0.92,
            "fill-extrusion-vertical-gradient": false,
          },
        },
      ];
    if (layer.type === "fill") {
      const color = /^water/.test(id)
        ? c.water
        : /park|wood|grass|pitch|track|cemetery/.test(id)
          ? c.green
          : id === "building"
            ? c.building
            : c.area;
      return [{ ...layer, paint: { "fill-color": color, "fill-opacity": id === "landuse_residential" ? 0.5 : 1 } }];
    }
    if (layer.type === "line") {
      const color = /^waterway/.test(id)
        ? c.water
        : /casing|rail/.test(id)
          ? c.edge
          : /motorway|trunk/.test(id)
            ? c.main
            : c.road;
      const paint = { ...layer.paint, "line-color": color };
      // The data only has the middle line of the Ciliwung, which is wider than a stream.
      if (id === "waterway_river") return [{ ...layer, paint: { ...paint, "line-width": ["interpolate", ["exponential", 2], ["zoom"], 12, 1.5, 18, 48] } }];
      return [{ ...layer, paint }];
    }
    if (layer.type === "symbol")
      return [{ ...layer, paint: { ...layer.paint, "text-color": c.text, "text-halo-color": c.halo, "text-halo-width": 1.4 } }];
    return [layer];
  });
  // Little contrast between roofs and walls, or a dense neighbourhood turns into stripes.
  return { ...style, layers, light: { anchor: "viewport", color: "#ffffff", intensity: dark ? 0.25 : 0.16 } };
}

const applyStyle = (map: MapLibreMap, dark: boolean) =>
  map.setStyle(STYLE, { diff: false, transformStyle: (_, next) => soften(next, dark) });

/** Ground-plane perspective blue location dot (oval halo + smooth pulse, matching Apple / farhanfym). */
function createBluePin() {
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:relative;width:24px;height:24px;display:grid;place-items:center;pointer-events:none;";

  const halo = document.createElement("span");
  halo.style.cssText =
    "position:absolute;width:64px;height:64px;border-radius:9999px;background:rgba(10,132,255,0.2);transform:scaleY(0.66);scale:var(--unscale,1);";

  const pulse = document.createElement("span");
  pulse.style.cssText =
    "position:absolute;width:44px;height:44px;border-radius:9999px;background:rgba(10,132,255,0.34);transform:scaleY(0.66);scale:var(--unscale,1);";
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    pulse.animate(
      { transform: ["scale(0.6, 0.4)", "scale(1.7, 1.12)"], opacity: [1, 0] },
      { duration: 2600, iterations: Infinity, easing: "cubic-bezier(0, 0, 0.2, 1)" },
    );

  const dot = document.createElement("span");
  dot.style.cssText =
    "position:relative;width:20px;height:20px;border-radius:9999px;background:#0a84ff;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.32);scale:var(--unscale,1);";

  wrap.append(halo, pulse, dot);
  return wrap;
}

/** The space the window leaves above and below itself, see AppFrame. */
const WINDOW_GAP = 84;
/** The zoom at which a widget this high shows the same as its window does once that has shrunk onto it. */
const widgetZoom = (height: number) =>
  PERMATA_DEPOK.fullZoom + Math.log2(height / (document.getElementById("desk")!.offsetHeight - WINDOW_GAP));

/** Fades the names on the map out, or back in. */
const showNames = (map: MapLibreMap, shown: boolean) =>
  map.getStyle()?.layers.forEach(({ id, type }) => {
    if (type !== "symbol") return;
    map.setPaintProperty(id, "text-opacity-transition", { duration: 200 });
    map.setPaintProperty(id, "text-opacity", shown ? 1 : 0);
  });

/** How tall the window was when its picture was taken. */
const STILL_HEIGHT = 1000;
const fullStill = (theme: string) => `/map-full-${theme}.webp`;
/**
 * The camera of the map stands 1.5 times the height of the window away. In a shorter window it is
 * closer, and the ground runs away faster. This is how much so, per pixel from the middle, for a
 * picture drawn `scale` times as large in a window `height` high.
 */
const runaway = (height: number, scale = 1) =>
  (Math.tan((PERMATA_DEPOK.pitch * Math.PI) / 180) / 1.5) * (scale / height - 1 / STILL_HEIGHT);

/** The pin, in the middle of what it lies in. */
function Pin() {
  const pin = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const dot = createBluePin();
    pin.current!.replaceChildren(dot);
    return () => dot.remove();
  }, []);
  return <div ref={pin} className="pointer-events-none absolute inset-0 grid place-items-center" />;
}

/** Puts the pin in the middle of the window. */
const toMiddle = (el: HTMLElement, behavior: ScrollBehavior) =>
  el.scrollTo({ left: (el.scrollWidth - el.clientWidth) / 2, top: (el.scrollHeight - el.clientHeight) / 2, behavior });

/**
 * The window on small screens: only the picture, larger than the window, to drag around. The real
 * map takes so much memory that Safari on a phone reloads the page, so it never starts there.
 */
function MapPan({ ref, leaving }: { ref: React.RefObject<HTMLDivElement | null>; leaving: boolean }) {
  const ground = useRef<HTMLDivElement>(null);
  // On its way to the widget and back the picture turns into the one there: to its scale, as far as
  // the shrinking doesn't see to that, and to its tilt.
  useLayoutEffect(() => {
    const win = ref.current!;
    const { offsetWidth: w, offsetHeight: h } = document.querySelector<HTMLElement>("[data-map-widget]")!;
    const shrunk = Math.max(w / win.clientWidth, h / win.clientHeight);
    const scale = 2 ** (PERMATA_DEPOK.stillZoom - PERMATA_DEPOK.fullZoom);
    const covering = Math.max(1, w / (h * 2.25)); // the picture is 1080 by 480
    const size = `calc(1 + var(--shut, 0) * ${(scale * covering) / shrunk - 1})`;
    const tilt = `calc(var(--shut, 0) * ${-runaway(h, scale)})`;
    ground.current!.style.setProperty("--fit", `matrix3d(${size},0,0,0, 0,${size},0,${tilt}, 0,0,1,0, 0,0,0,1)`);
  }, [ref, leaving]);
  useLayoutEffect(() => {
    // Newer browsers return a promise here, which must not become the cleanup of the effect.
    toMiddle(ref.current!, "instant");
  }, [ref]);
  return (
    <div
      ref={ref}
      tabIndex={0}
      role="group"
      aria-label={PERMATA_DEPOK.name}
      className="absolute inset-0 overflow-auto overscroll-contain [scrollbar-width:none]"
    >
      {/* Clipped, or the picture makes the way to scroll longer while it is turned. */}
      <div className="relative h-[max(100%,1000px)] w-[max(100%,1896px)] overflow-clip">
        {/* Only while it moves: a layer of its own this large takes a lot of memory. */}
        <div ref={ground} className="absolute inset-0 in-data-morphing:[transform:var(--fit)]">
          {["light", "dark"].map((theme) => (
            <Image
              key={theme}
              src={fullStill(theme)}
              alt=""
              fill
              unoptimized
              draggable={false}
              className={`object-cover ${theme === "dark" ? "hidden dark:block" : "dark:hidden"}`}
            />
          ))}
        </div>
        <Pin />
      </div>
    </div>
  );
}

/**
 * A picture of the same map, taken without its pin, in both themes. The widget on small screens is
 * only this: starting the real map holds up the page just as the first scenes play. In the window
 * it fills the time until the real one has loaded, or that would open empty and get its map later.
 */
function MapStill({ mode }: { mode: "widget" | "full" }) {
  // Tilts the picture as far as the map in this window, so nothing shifts when that takes over.
  const tilt = useCallback((img: HTMLImageElement | null) => {
    const height = img?.parentElement?.offsetHeight;
    if (!height) return;
    img.style.transform = `matrix3d(1,0,0,0, 0,1,0,${-runaway(height)}, 0,0,1,0, 0,0,0,1)`;
  }, []);
  return (
    <>
      {["light", "dark"].map((theme) => {
        const shown = theme === "dark" ? "hidden dark:block" : "dark:hidden";
        return mode === "widget" ? (
          <Image key={theme} src={`/map-${theme}.webp`} alt="" fill sizes="100vw" className={`object-cover ${shown}`} />
        ) : (
          // Not fitted to the window: a larger one shows more of the map, not the same part larger.
          <Image
            key={theme}
            ref={tilt}
            src={fullStill(theme)}
            alt=""
            width={1896}
            height={STILL_HEIGHT}
            unoptimized
            className={`absolute top-1/2 left-1/2 h-auto w-[max(100%,1896px)] max-w-none -translate-1/2 ${shown}`}
          />
        );
      })}
      <Pin />
    </>
  );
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
  const { t, dark, minimized } = useOS();
  const leaving = mode === "full" && minimized.includes("maps");
  const container = useRef<HTMLDivElement>(null);
  const needle = useRef<SVGSVGElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const darkRef = useRef(dark);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const pan = useRef<HTMLDivElement>(null);
  const still = !useWide();

  useEffect(() => {
    darkRef.current = dark;
  }, [dark]);

  useEffect(() => {
    const el = container.current;
    if (!el || still) return;
    let alive = true;
    let observer: ResizeObserver | null = null;

    // Starting a map holds the page up for a moment, so that waits until the lock screen is there,
    // and in the window until that has opened over its picture.
    const load = () =>
      import("maplibre-gl")
        .then((maplibregl) => {
          if (!alive || !container.current) return;
          // The bundler hides where the package lives, so the map can't find its worker by itself.
          maplibregl.setWorkerUrl(
            new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href,
          );
          const map = new maplibregl.Map({
            container: container.current,
            center: PERMATA_DEPOK.coords,
            zoom: mode === "widget" ? widgetZoom(container.current.offsetHeight) : PERMATA_DEPOK.fullZoom,
            pitch: PERMATA_DEPOK.pitch,
            bearing: PERMATA_DEPOK.bearing,
            interactive: mode === "full",
            attributionControl: mode === "full" ? { compact: true } : false,
          });
          mapRef.current = map;
          applyStyle(map, darkRef.current);

          const syncNeedle = () => {
            if (needle.current) {
              needle.current.style.transform = `rotate(${(-map.getBearing()).toFixed(1)}deg)`;
            }
          };
          syncNeedle();

          if (mode === "full") {
            map.on("rotate", syncNeedle);
            map.once("idle", () => alive && setReady(true));
          }

          new maplibregl.Marker({ element: createBluePin() }).setLngLat(PERMATA_DEPOK.coords).addTo(map);

          observer = new ResizeObserver(([{ contentRect }]) => {
            map.resize();
            if (mode === "widget" && contentRect.height) map.setZoom(widgetZoom(contentRect.height));
          });
          observer.observe(container.current);
        })
        .catch(() => {
          if (alive) setFailed(true);
        });
    const opening = mode === "full" ? setTimeout(load, 700) : undefined;
    const cancel = opening ? () => clearTimeout(opening) : afterBoot(2.4, load);

    return () => {
      alive = false;
      cancel();
      observer?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [mode, still]);

  const prevDark = useRef(dark);
  useEffect(() => {
    if (prevDark.current === dark) return;
    prevDark.current = dark;
    if (mapRef.current) applyStyle(mapRef.current, dark);
  }, [dark]);

  // On its way back into the widget the map returns to what that shows. The names on it are smaller
  // than there, so they go, and those in the widget come up with it.
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (leaving && pan.current) toMiddle(pan.current, calm ? "instant" : "smooth");
    const map = mapRef.current;
    if (!map || mode === "widget" || !ready) return;
    showNames(map, !leaving);
    if (!leaving) return;
    map.easeTo({
      center: PERMATA_DEPOK.coords,
      zoom: PERMATA_DEPOK.fullZoom,
      pitch: PERMATA_DEPOK.pitch,
      bearing: PERMATA_DEPOK.bearing,
      duration: 400,
      easing: (p) => 1 - (1 - p) ** 3,
    });
  }, [leaving, mode, ready]);

  const resetNorth = useCallback(() => {
    mapRef.current?.easeTo({ bearing: 0, pitch: PERMATA_DEPOK.pitch, duration: 500 });
  }, []);

  const recenter = useCallback(() => {
    if (pan.current) toMiddle(pan.current, matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");
    mapRef.current?.flyTo({
      center: PERMATA_DEPOK.coords,
      zoom: PERMATA_DEPOK.fullZoom,
      pitch: PERMATA_DEPOK.pitch,
      bearing: PERMATA_DEPOK.bearing,
      duration: 850,
    });
  }, []);

  const toolBtn =
    "glass grid size-11 place-items-center rounded-full text-ink transition-transform hover:scale-105 active:scale-95";

  if (failed) {
    return (
      <div className="flex size-full flex-col items-center justify-center gap-2 bg-[#f6f2ea] p-4 text-center text-xs text-soft dark:bg-[#22252c]">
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
      className={`relative size-full overflow-hidden bg-[#f6f2ea] dark:bg-[#22252c] ${
        mode === "full" && !still ? "cursor-grab active:cursor-grabbing" : ""
      }`}
    >
      {still && mode === "full" ? <MapPan ref={pan} leaving={leaving} /> : (still || mode === "full") && <MapStill mode={mode} />}
      {!still && (
        <div
          ref={container}
          className={`size-full transition-opacity duration-300 ${mode === "full" && !ready ? "opacity-0" : ""} [&_.maplibregl-ctrl-attrib]:text-[9px] [&_.maplibregl-ctrl-attrib]:opacity-65`}
        />
      )}

      {/* Top-left floating glass location pill. In the window it is larger, and shrinks along to this size. */}
      <h2
        className={`glass pointer-events-none absolute z-10 rounded-full font-semibold text-ink ${
          mode === "widget" ? "top-3 left-3 px-3 py-1 text-xs" : "top-(--in) left-(--in) origin-[calc(-1*var(--in))_calc(-1*var(--in))] translate-x-(--cut-x,0px) translate-y-(--cut-y,0px) scale-(--unscale,1) px-(--in) py-[calc(0.5rem-0.25rem*var(--shut,0))] text-[length:calc(0.875rem-0.125rem*var(--shut,0))] leading-[calc(1.25rem-0.25rem*var(--shut,0))] [--in:calc(1rem-0.25rem*var(--shut,0))]"
        }`}
      >
        {site.city}
      </h2>

      {/* Widget mode: full-card click target to expand cleanly like farhanfym.my.id */}
      {mode === "widget" && onExpand && (
        <button
          type="button"
          onClick={onExpand}
          // Has the picture here by the time of the click.
          onPointerEnter={() => {
            new window.Image().src = fullStill(dark ? "dark" : "light");
          }}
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
          {/* The real map brings its own. */}
          {still && (
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener"
              className="absolute bottom-3 left-4 z-10 rounded-full bg-panel/70 px-2 py-1 text-[9px] text-soft"
            >
              OpenFreeMap © OpenMapTiles © OpenStreetMap
            </a>
          )}
          <div className="absolute right-4 bottom-8 z-10 flex flex-col gap-3">
            {/* A picture always has north in the same place. */}
            {!still && (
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
            )}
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
