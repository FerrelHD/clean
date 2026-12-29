"use client";

import { FastForward, Pause, Play, Rewind } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotionConfig,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { logos } from "@/data/logos";
import { journey, stack } from "@/data/site";
import { useGenie } from "@/lib/genie";
import { tracks } from "@/lib/music";
import { cues, fitDesk } from "@/lib/timeline";
import { useCue } from "@/lib/use-cue";
import { Maps } from "./apps/maps";
import { Messages } from "./apps/messages";
import { Music } from "./apps/music";
import { Notes } from "./apps/notes";
import { Photos } from "./apps/photos";
import { Terminal } from "./apps/terminal";
import { Work } from "./apps/work";
import { MapCanvas } from "./depok-map";
import { AppIcon, LogoTile, type AppIconId } from "./icons";
import { useOS, type AppId } from "./os-provider";

const apps = { chat: Messages, notes: Notes, music: Music, terminal: Terminal, photos: Photos, maps: Maps };
const appIds = Object.keys(apps) as (keyof typeof apps)[];

/**
 * One running app. It stays mounted until it is closed, so a minimized chat or terminal is still
 * there afterwards. The outer box opens and closes, the inner one goes in and out of the dock.
 */
function AppFrame({ id, instant }: { id: keyof typeof apps; instant: boolean }) {
  const { app, open, minimized } = useOS();
  const App = apps[id];
  const map = id === "maps";
  const ref = useRef<HTMLDivElement>(null);
  const isMinimized = minimized.includes(id);
  useGenie(ref, {
    target: map ? "[data-map-widget]" : `[data-dock-id="${id}"]`,
    minimized: isMinimized,
    instant,
    morph: map,
  });
  const gone = { opacity: 0, scale: 0.94, y: 14 };
  return (
    <motion.div
      initial={map ? false : { opacity: 0, scale: 0.92, y: 28 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ ...gone, transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } }}
      transition={{ type: "spring", bounce: 0.18, duration: 0.4 }}
      style={{ zIndex: (map ? 60 : 40) + open.indexOf(id) }}
      inert={app !== id}
      className={`fixed inset-x-3 top-18 ${
        // On small screens Work scrolls with the page, and what is behind it would stick out.
        isMinimized ? "pointer-events-none" : app === id ? "" : "max-lg:invisible"
      } ${
        map ? "bottom-3 lg:absolute" : "bottom-26 lg:absolute lg:inset-0"
      }`}
    >
      {/* Only the window in front casts a shadow, or they would add up. */}
      <div ref={ref} className={`size-full ${app === id || isMinimized ? "" : "*:shadow-none!"}`}>
        <App />
      </div>
    </motion.div>
  );
}

export function Desktop({ beat }: { beat: MotionValue<number> }) {
  const { app, open, minimized, openApp, closeApp, minimizeApp, resetWindows } = useOS();
  const [on, setOn] = useState(false);
  useMotionValueEvent(beat, "change", (b) => {
    const active = b >= cues.desk && b < cues.chat;
    setOn(active);
    if (!active) resetWindows();
  });
  const overlayApp = app === "work" ? null : app;
  const workMinimized = minimized.includes("work");
  const root = useRef<HTMLElement>(null);
  const workWrap = useRef<HTMLDivElement>(null);
  useGenie(workWrap, { target: '[data-dock-id="work"]', minimized: workMinimized, instant: !on });

  useLayoutEffect(() => {
    fitDesk();
    const watch = new ResizeObserver(fitDesk);
    watch.observe(root.current!);
    watch.observe(document.getElementById("stage")!);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!overlayApp) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (overlayApp === "maps") minimizeApp("maps");
      else closeApp();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [overlayApp, closeApp, minimizeApp]);

  return (
    <div className="desk-way">
      <section
        ref={root}
        id="desk"
        data-scene
        data-on={on}
        className="desk relative z-20 px-3 pt-20 pb-4 lg:flex lg:flex-col lg:px-4 lg:pt-22 lg:pb-5"
      >
        <div className="mx-auto grid w-full max-w-[1500px] grid-cols-1 gap-3 lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)_13rem] lg:gap-6">
          <div className="grid grid-cols-2 gap-3 lg:min-h-0 lg:grid-cols-1 lg:grid-rows-2 lg:gap-5 lg:[&>*]:min-h-0">
            <Arrive beat={beat} order={0} className="from-left grid">
              <Journey />
            </Arrive>
            <Arrive beat={beat} order={2} className="from-left grid">
              <Stack />
            </Arrive>
          </div>
          <div
            data-slot="window"
            className="desk-window relative z-1 max-lg:order-last lg:min-h-0">
            <div
              ref={workWrap}
              inert={app !== "work" || workMinimized}
              style={{ zIndex: 40 + open.indexOf("work") }}
              className={`relative h-full max-lg:*:min-h-svh ${workMinimized ? "pointer-events-none" : ""} ${
                app === "work" || workMinimized ? "" : "*:shadow-none!"
              }`}
            >
              <Work />
            </div>
            <AnimatePresence>
              {overlayApp && overlayApp !== "maps" && (
                <motion.div
                  key="backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  // Level with the window in front, which comes later and so lies over it.
                  style={{ zIndex: 40 + open.indexOf(overlayApp) }}
                  className="fixed inset-0 bg-black/35 lg:hidden"
                  onClick={() => openApp("work")}
                />
              )}
              {appIds.map(
                (id) => id !== "maps" && open.includes(id) && <AppFrame key={id} id={id} instant={!on} />,
              )}
            </AnimatePresence>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:min-h-0 lg:grid-cols-1 lg:grid-rows-2 lg:gap-5 lg:[&>*]:min-h-0">
            <Arrive beat={beat} order={1} className="from-right grid">
              <NowPlaying />
            </Arrive>
            <Arrive beat={beat} order={3} className="from-right grid">
              <DepokMap />
            </Arrive>
          </div>
        </div>
        <Dock beat={beat} />
        {/* Outside the window's place, because the map goes over the dock and the widgets. */}
        <AnimatePresence>
          {open.includes("maps") && <AppFrame key="maps" id="maps" instant={!on} />}
        </AnimatePresence>
      </section>
    </div>
  );
}

/** The window is there about 0.5s after the cue and full by 1s, see window-morph.tsx. The rest follows it. */
const AFTER_WINDOW = 0.78;

/**
 * Brings one piece of the desktop in: the widgets, then the dock, then its
 * icons. `order` is its turn. The movement itself is in globals.css, driven by `--arrive`.
 */
function useArrival(beat: MotionValue<number>, order: number) {
  const p = useCue(beat, cues.desk, {
    to: cues.chat,
    delay: AFTER_WINDOW + order * 0.08,
    bounce: 0.28,
  });
  return { "--arrive": p } as React.CSSProperties;
}

function Arrive({
  beat,
  order,
  className,
  children,
}: {
  beat: MotionValue<number>;
  order: number;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div style={useArrival(beat, order)} className={className}>
      {children}
    </motion.div>
  );
}

const card = "relative h-60 overflow-hidden rounded-3xl bg-panel shadow-window lg:h-auto";

function Journey() {
  const { t, lang } = useOS();
  return (
    <section className={`${card} flex flex-col`}>
      <h2 className="shrink-0 p-4 pb-2 text-xs font-medium text-soft">{t.journey}</h2>
      <div
        tabIndex={0}
        aria-label={t.journey}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-0.5 pb-4 [scrollbar-width:none]"
      >
        <ol className="relative space-y-2.5 pl-5 text-[13px] leading-tight">
          <span className="line-in absolute top-1.5 bottom-2 left-[5px] w-px bg-linear-to-b from-accent via-line to-transparent" />
          <li className="row-in relative">
            <span className="absolute top-0.5 -left-5 size-[11px] rounded-full bg-accent ring-3 ring-accent/20" />
            <p className="font-semibold">Exzellenz</p>
            <p className="mt-0.5 text-xs text-soft">Fullstack Developer</p>
          </li>
          <li style={{ "--i": 1 } as React.CSSProperties} className="row-in relative">
            <span className="absolute top-1 -left-[17px] size-[5px] rounded-full bg-ghost" />
            Universitas Gunadarma
            <span className="block text-xs text-soft">{t.degree}</span>
          </li>
          {journey.map((j, i) => (
            <li key={j.slug} style={{ "--i": i + 2 } as React.CSSProperties} className="row-in relative">
              <span className="absolute top-1 -left-[17px] size-[5px] rounded-full bg-ghost" />
              <Link
                href={`/${lang}/work/${j.slug}`}
                scroll={false}
                data-cursor={t.cursor.view}
                className="block after:absolute after:-inset-1 hover:text-accent-ink"
              >
                {j.title}
                <span className="block text-xs text-soft">{j.role[lang]}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Stack() {
  const { t, lang } = useOS();
  return (
    <section className={`${card} flex flex-col`}>
      <h2 className="flex justify-between p-4 pb-1.5 text-xs font-medium text-soft">
        {t.stack} <span>{stack.length}</span>
      </h2>
      <ul
        tabIndex={0}
        aria-label={t.stack}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3 [scrollbar-width:none]"
      >
        {stack.map((s, i) => (
          // Further down they are out of sight, and all come in together.
          <li key={s.id} style={{ "--i": Math.min(i, 6) + 2 } as React.CSSProperties} className="row-in flex items-center gap-2.5 border-b border-line py-2 last:border-0">
            <LogoTile id={s.id} className="size-7" />
            <span className="text-[13px] leading-tight font-semibold">
              {logos[s.id].name}
              <span className="block text-xs font-normal text-soft">{s.use[lang]}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function NowPlaying() {
  const { t, music, openApp } = useOS();
  const track = tracks[music.index];
  const Icon = music.playing ? Pause : Play;
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!music.playing) return;
    const sync = () => {
      const total = music.length();
      setProgress(total ? Math.min(100, (music.elapsed() / total) * 100) : 0);
    };
    sync();
    const id = setInterval(sync, 250);
    return () => clearInterval(id);
  }, [music]);

  const btn =
    "grid size-8 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white active:scale-95";

  return (
    <section className={`${card} relative flex flex-col justify-between bg-[#1c1c20]! p-4 text-white`}>
      {/* Ambient Apple Music artwork backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-6 bg-cover bg-center opacity-70 blur-2xl saturate-150 transition-[background-image] duration-700"
        style={{ backgroundImage: `url("${track.cover}")` }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-black/45 to-black/75"
      />

      {/* Top row: album art + Apple Music open trigger */}
      <div className="relative z-1 flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => openApp("music")}
          aria-label={t.openPlayer}
          data-cursor={t.cursor.open}
          className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-white/10 shadow-lg ring-1 ring-white/20 transition-transform hover:scale-105 active:scale-95"
        >
          <span
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url("${track.cover}")` }}
          />
        </button>
        <button
          type="button"
          onClick={() => openApp("music")}
          aria-label={t.openPlayer}
          data-cursor={t.cursor.open}
          className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white/90 backdrop-blur-md transition-colors hover:bg-white/25"
        >
          {t.music}
        </button>
      </div>

      {/* Bottom: track info + live progress bar + macOS transport controls */}
      <div className="relative z-1 mt-auto pt-3">
        <p className="truncate text-[13px] leading-tight font-semibold text-white">{track.title}</p>
        <p className="mt-0.5 truncate text-xs text-white/75">{track.artist}</p>

        <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-white/20" aria-hidden>
          <span
            className="block h-full rounded-full bg-white transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-2 flex items-center justify-center gap-1.5">
          <button type="button" aria-label={t.prev} onClick={() => music.skip(-1)} className={btn}>
            <Rewind className="size-3.5 fill-current" />
          </button>
          <button
            type="button"
            data-cursor={music.playing ? t.cursor.pause : t.cursor.play}
            onClick={music.toggle}
            aria-label={`${music.playing ? t.pause : t.play}: ${track.title}`}
            className="grid size-9 place-items-center rounded-full bg-white text-[#141418] shadow-md transition-transform hover:scale-105 active:scale-95"
          >
            <Icon className={`size-4 fill-current ${music.playing ? "" : "translate-x-[1px]"}`} />
          </button>
          <button type="button" aria-label={t.next} onClick={() => music.skip(1)} className={btn}>
            <FastForward className="size-3.5 fill-current" />
          </button>
        </div>
      </div>
    </section>
  );
}

/** Live 3D map of Depok, which grows into a window. */
function DepokMap() {
  const { openApp } = useOS();
  return (
    <section data-map-widget className={card}>
      <MapCanvas mode="widget" onExpand={() => openApp("maps")} />
    </section>
  );
}

/** The project with its own place in the dock. */
const featured = { slug: "charles-leclerc", title: "Charles Leclerc #16" };

function Dock({ beat }: { beat: MotionValue<number> }) {
  const { t, lang, app, open, minimized, openApp } = useOS();
  const mouse = useMotionValue(Infinity);
  const items: { id: AppIconId; label: string }[] = [
    { id: "work", label: t.folder },
    { id: "chat", label: t.nav.chat },
    { id: "notes", label: t.notes },
    { id: "music", label: t.music },
    { id: "terminal", label: t.terminal },
    { id: "photos", label: t.photos },
  ];
  return (
    <motion.div
      style={useArrival(beat, 4.5)}
      className="dock-in sticky bottom-3 z-50 mx-auto mt-4 w-fit lg:static lg:mt-5"
    >
      <nav
        aria-label="Dock"
        onPointerMove={(e) => e.pointerType === "mouse" && mouse.set(e.clientX)}
        onPointerLeave={() => mouse.set(Infinity)}
        className="flex h-16 items-end gap-0.5 rounded-[1.4rem] border border-white/30 bg-white/60 px-1.5 pb-1.5 shadow-window backdrop-blur-xl backdrop-saturate-150 sm:h-18 lg:bg-white/40 sm:gap-1.5 sm:px-2.5 dark:border-white/10 dark:bg-black/50"
      >
        {items.map(({ id, label }, i) => (
          <DockIcon
            key={id}
            beat={beat}
            index={i}
            id={id}
            label={label}
            mouse={mouse}
            active={id === app}
            running={open.includes(id as AppId)}
            minimized={minimized.includes(id as AppId)}
          >
            <button
              type="button"
              aria-label={label}
              className="absolute inset-0 rounded-2xl"
              onClick={() => openApp(id as AppId)}
            />
          </DockIcon>
        ))}
        <span className="mx-1 h-11 w-px self-center bg-ink/20" />
        <DockIcon beat={beat} index={items.length} id="leclerc" label={featured.title} mouse={mouse}>
          <Link
            href={`/${lang}/work/${featured.slug}`}
            scroll={false}
            aria-label={featured.title}
            className="absolute inset-0 rounded-2xl"
          />
        </DockIcon>
      </nav>
    </motion.div>
  );
}

function DockIcon({
  beat,
  index,
  id,
  label,
  mouse,
  active,
  running,
  minimized,
  children,
}: {
  beat: MotionValue<number>;
  index: number;
  id: AppIconId;
  label: string;
  mouse: MotionValue<number>;
  active?: boolean;
  running?: boolean;
  minimized?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const art = useRef<HTMLSpanElement>(null);
  const calm = useReducedMotionConfig();
  const target = useTransform(mouse, (x) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box || !Number.isFinite(x)) return 1;
    return 1 + 0.42 * Math.max(0, 1 - Math.abs(x - box.left - box.width / 2) / 130);
  });
  const grow = useSpring(target, { stiffness: 320, damping: 26, mass: 0.3 });
  const width = useTransform(grow, (g) => `calc(var(--size) * ${g})`);
  const arrival = useArrival(beat, 5.5 + index * 0.55);

  useEffect(() => {
    if (!minimized || calm || !art.current) return;
    // The window has just gone in.
    const controls = animate(art.current, { y: [0, -5, 0] }, { duration: 0.34, delay: 0.56, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [minimized, calm]);

  return (
    <motion.span
      ref={ref}
      data-dock-id={id}
      style={{ ...arrival, width }}
      className="dock-icon group/dock relative block aspect-square shrink-0 [--size:min(2.75rem,11vw)] active:brightness-90 sm:[--size:3.35rem]"
    >
      <span ref={art} className="block size-full">
        <AppIcon id={id} className="size-full drop-shadow-md" />
      </span>
      <span className="glass pointer-events-none absolute bottom-[112%] left-1/2 hidden lg:block -translate-x-1/2 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap opacity-0 shadow-md transition-opacity group-hover/dock:opacity-100 group-has-focus-visible/dock:opacity-100">
        {label}
      </span>
      {running && (
        <span
          className={`absolute -bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full ${active ? "bg-ink" : "bg-ink/40"}`}
        />
      )}
      {children}
    </motion.span>
  );
}
