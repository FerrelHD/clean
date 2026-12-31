"use client";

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
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { logos, type LogoId } from "@/data/logos";
import { projects, uses } from "@/data/projects";
import { experience, stack } from "@/data/site";
import { useGenie } from "@/lib/genie";
import { lens } from "@/lib/lens";
import { tracks } from "@/lib/music";
import { isWide } from "@/lib/is-wide";
import { scrollPage } from "@/lib/smooth-scroll";
import { cues, fitDesk, returning } from "@/lib/timeline";
import { slotRect } from "@/lib/use-box";
import { useCue } from "@/lib/use-cue";
import { Experience, WorkingNow } from "./apps/experience";
import { Maps } from "./apps/maps";
import { Messages } from "./apps/messages";
import { Music } from "./apps/music";
import { Notes } from "./apps/notes";
import { Photos } from "./apps/photos";
import { Terminal } from "./apps/terminal";
import { Zoom } from "./apps/window";
import { Work } from "./apps/work";
import { MapCanvas } from "./depok-map";
import { AppIcon, LogoTile, type AppIconId } from "./icons";
import { useOS, type AppId } from "./os-provider";

const apps = { chat: Messages, notes: Notes, music: Music, terminal: Terminal, photos: Photos, maps: Maps, experience: Experience };
const appIds = Object.keys(apps) as (keyof typeof apps)[];
/** The apps that a widget grows into, with that widget. They go back into it, instead of into the dock. */
const widgets: Partial<Record<AppId, string>> = {
  maps: "[data-map-widget]",
  experience: "[data-widget=experience]",
};

/**
 * One running app. It stays mounted until it is closed, so a minimized chat or terminal is still
 * there afterwards. The outer box opens and closes, the inner one goes in and out of the dock.
 */
function AppFrame({ id, instant }: { id: keyof typeof apps; instant: boolean }) {
  const { app, open, minimized } = useOS();
  const App = apps[id];
  const widget = widgets[id];
  const ref = useRef<HTMLDivElement>(null);
  const isMinimized = minimized.includes(id);
  useGenie(ref, {
    target: widget ?? `[data-dock-id="${id}"]`,
    minimized: isMinimized,
    instant,
    morph: Boolean(widget),
  });
  const gone = { opacity: 0, scale: 0.94, y: 14 };
  const [zoomed, setZoomed] = useState(false);
  const zoom = useMemo(() => ({ zoomed, toggle: () => setZoomed((z) => !z) }), [zoomed]);
  return (
    <motion.div
      initial={widget ? false : { opacity: 0, scale: 0.92, y: 28 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ ...gone, transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } }}
      transition={{ type: "spring", bounce: 0.18, duration: 0.4 }}
      data-zoomed={(zoomed && app === id) || undefined}
      style={{ zIndex: (widget ? 60 : 40) + open.indexOf(id) }}
      inert={app !== id}
      className={`app-frame fixed top-18 ${
        // On small screens Work scrolls with the page, and what is behind it would stick out.
        isMinimized ? "pointer-events-none" : app === id ? "" : "max-lg:invisible"
      } ${
        widget
          ? `inset-x-3 bottom-3 lg:absolute ${id === "maps" ? "" : "lg:mx-auto lg:max-h-184 lg:max-w-4xl"}`
          : zoomed ? "app-zoomed" : "inset-x-3 bottom-26 lg:absolute lg:inset-0"
      }`}
    >
      {/* Only the window in front casts a shadow, or they would add up. */}
      <div ref={ref} className={`size-full ${app === id || isMinimized ? "" : "*:shadow-none!"}`}>
        <Zoom value={zoom}>
          <App />
        </Zoom>
      </div>
    </motion.div>
  );
}

export function Desktop({ beat }: { beat: MotionValue<number> }) {
  const { app, open, minimized, openApp, closeApp, minimizeApp, resetWindows, atHome } = useOS();
  const [on, setOn] = useState<false | "played" | "at once">(false);
  useMotionValueEvent(beat, "change", (b) => {
    const active = b >= cues.desk && b < cues.chat;
    if (active === Boolean(on)) return;
    const back = returning();
    setOn(active && (back ? "at once" : "played"));
    // Only on the way out: an app picked on the phone is already open on the way in.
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
    // A project on top closes on the same key, and what it was opened from should still be there then.
    if (!overlayApp || !atHome) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (widgets[overlayApp]) minimizeApp(overlayApp);
      else closeApp();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [overlayApp, atHome, closeApp, minimizeApp]);

  return (
    <div className="desk-way">
      <section
        ref={root}
        id="desk"
        data-scene
        data-on={Boolean(on)}
        data-at-once={on === "at once" || undefined}
        className="desk relative z-20 px-3 pt-20 lg:flex lg:flex-col lg:px-4 lg:pt-22 lg:pb-5"
      >
        {/* The widgets grow with the screen, up to a point. Laptops keep them narrow, for the window's sake. */}
        <div className="mx-auto grid w-full max-w-[1760px] grid-cols-1 gap-3 [--side:clamp(13rem,14.6vw,17.5rem)] lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)] lg:grid-cols-[var(--side)_minmax(0,1fr)_var(--side)] lg:gap-6">
          <div className="grid grid-cols-2 gap-3 lg:min-h-0 lg:grid-cols-1 lg:grid-rows-2 lg:gap-5 lg:[&>*]:min-h-0">
            <Arrive beat={beat} order={0} className="from-left grid">
              <ExperienceCard />
            </Arrive>
            <Arrive beat={beat} order={2} className="from-left grid">
              <Stack />
            </Arrive>
          </div>
          <div
            data-slot="window"
            className="desk-window relative z-1 max-lg:order-last max-lg:-mx-3 lg:min-h-0">
            <div
              ref={workWrap}
              inert={app !== "work" || workMinimized}
              style={{ zIndex: 40 + open.indexOf("work") }}
              className={`desk-list relative h-full max-lg:*:min-h-svh ${workMinimized ? "pointer-events-none" : ""} ${
                app === "work" || workMinimized ? "" : "*:shadow-none!"
              }`}
            >
              <Work />
            </div>
            <AnimatePresence>
              {overlayApp && !widgets[overlayApp] && (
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
                (id) => !widgets[id] && open.includes(id) && <AppFrame key={id} id={id} instant={!on} />,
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
        {/* Outside the window's place, because these go over the dock and the widgets. */}
        <AnimatePresence>
          {appIds.map((id) => widgets[id] && open.includes(id) && <AppFrame key={id} id={id} instant={!on} />)}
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
    covered: 0.6, // the closing chat fades in over all of it
  });
  return { "--arrive": p } as React.CSSProperties;
}

/**
 * Pulls a widget in behind the folder as the window goes back into it, from 0 to 1 in `--tuck`.
 * `--to-x` and `--to-y` are how far that is from its own place.
 */
function useTuck(beat: MotionValue<number>, order: number) {
  const ref = useRef<HTMLDivElement>(null);
  const tuck = useMotionValue(0);
  const calm = useReducedMotionConfig();
  useEffect(() => {
    let away = beat.get() < cues.desk;
    return beat.on("change", (b) => {
      if (b < cues.desk === away) return;
      away = !away;
      const el = ref.current!;
      const desk = document.getElementById("desk")!;
      if (!away) {
        // Out of sight it starts behind the window again. Turned back on the way, it returns from there.
        if (calm || tuck.get() > 0.99) tuck.jump(0);
        else animate(tuck, 0, { duration: 0.3 });
        return;
      }
      const folder = slotRect("folder", desk);
      if (calm || !folder) return;
      el.style.setProperty("--to-x", `${folder.x + folder.w / 2 - el.offsetLeft - el.offsetWidth / 2}px`);
      el.style.setProperty("--to-y", `${folder.y + folder.h * 0.6 - el.offsetTop - el.offsetHeight / 2}px`);
      animate(tuck, 1, { duration: 0.5, ease: [0.4, 0, 0.3, 1], delay: order * 0.025 });
    });
  }, [beat, tuck, calm, order]);
  return { ref, style: { "--tuck": tuck } as React.CSSProperties };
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
  const { ref, style } = useTuck(beat, order);
  return (
    <motion.div ref={ref} style={{ ...useArrival(beat, order), ...style }} className={className}>
      {children}
    </motion.div>
  );
}

const card = "relative h-48 overflow-hidden rounded-3xl bg-panel shadow-window lg:h-auto";

/** Fades out what the widget has no room for. */
const fade = "min-h-0 flex-1 overflow-hidden [mask-image:linear-gradient(#000_calc(100%-2.75rem),transparent)]";

/** Lies over all of a widget and opens its window. */
function OpenWidget({ id, label }: { id: AppId; label: string }) {
  const { t, openApp } = useOS();
  return (
    <button
      type="button"
      onClick={() => openApp(id)}
      aria-label={t.replies.open(label)}
      data-cursor={t.cursor.open}
      className="absolute inset-0 z-10 rounded-[inherit] focus-visible:-outline-offset-2"
    />
  );
}

/** Where I work now, and one line for each step before it. */
function ExperienceCard() {
  const { t, lang } = useOS();
  const [now, ...before] = experience;
  return (
    <section data-widget="experience" className={`${card} flex flex-col`}>
      <OpenWidget id="experience" label={t.experience} />
      <h2 className="shrink-0 p-4 pb-2 text-xs font-medium text-soft">{t.experience}</h2>
      <div className={`${fade} px-4 pt-0.5`}>
        <ol className="relative flex flex-col gap-2 pl-5 text-[13px] leading-tight lg:gap-3 min-[1800px]:text-sm">
          <span className="line-in absolute top-1.5 bottom-2 left-[5px] w-px bg-linear-to-b from-accent via-line to-transparent" />
          <li className="row-in relative">
            <span className="absolute top-0.5 -left-5 size-[11px] rounded-full bg-accent ring-3 ring-accent/20" />
            <p className="font-semibold">{now.title[lang]}</p>
            <p className="mt-0.5 mb-1.5 text-xs text-soft">{now.role[lang]}</p>
            <WorkingNow />
          </li>
          {before.map((step, i) => (
            <li key={step.title.en} style={{ "--i": i + 1 } as React.CSSProperties} className="row-in relative">
              <span className="absolute top-1 -left-[17px] size-[5px] rounded-full bg-ghost" />
              <span className="block truncate">{step.title[lang]}</span>
              <span className="mt-0.5 hidden truncate text-xs text-soft lg:block">{step.role[lang]}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** What I work with. Pressing one narrows the Work folder down to the projects that use it. */
function Stack() {
  const { t, lang, app, tech, setTech, openApp } = useOS();
  const pick = (id: LogoId) => {
    setTech(tech === id && app === "work" ? null : id); // behind another window it only comes back
    openApp("work");
    // On small screens the folder is further down. Its top goes right below the menu.
    const folder = document.querySelector("[data-slot=window]")!.getBoundingClientRect().top;
    if (!isWide()) scrollPage(scrollY + folder - 64, true);
  };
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
        {stack.map((s, i) => {
          const count = projects.filter((p) => uses(p, s.id)).length;
          const inside = (
            <>
              <LogoTile id={s.id} className="size-7" />
              <span className="min-w-0 flex-1 text-[13px] leading-tight font-semibold">
                {logos[s.id].name}
                <span className="block text-xs font-normal text-soft">{s.use[lang]}</span>
              </span>
            </>
          );
          return (
            // Further down they are out of sight, and all come in together.
            <li key={s.id} style={{ "--i": Math.min(i, 6) + 2 } as React.CSSProperties} className="row-in border-b border-line last:border-0">
              {count ? (
                <button
                  type="button"
                  aria-pressed={tech === s.id}
                  aria-label={`${logos[s.id].name}, ${t.usedIn(count)}`}
                  data-cursor={t.cursor.view}
                  onClick={() => pick(s.id)}
                  className="group/tech relative isolate flex w-full items-center gap-2.5 py-2 text-left transition-[scale] duration-300 before:absolute before:-inset-x-2 before:inset-y-0.5 before:-z-1 before:rounded-xl before:transition-colors hover:before:bg-ink/5 active:scale-97 aria-pressed:before:bg-accent/12"
                >
                  {inside}
                  <span className="text-xs text-soft tabular-nums group-aria-pressed/tech:font-semibold group-aria-pressed/tech:text-accent-ink">{count}</span>
                </button>
              ) : (
                <span className="flex items-center gap-2.5 py-2">{inside}</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The current track as a small music widget, which opens the player. */
function NowPlaying() {
  const { t, music, openApp } = useOS();
  const track = tracks[music.index];
  return (
    <section aria-label={t.nowPlaying} className={card}>
      <button
        type="button"
        onClick={() => openApp("music")}
        aria-label={`${t.openPlayer}: ${track.title}, ${track.artist}`}
        data-cursor={t.cursor.open}
        className="group flex size-full flex-col p-4 text-left"
      >
        {/* The cover is the largest square that fits above the text. */}
        <span className="block aspect-square min-h-0 w-full shrink [container-type:size]">
          <span
            style={{ backgroundImage: `url("${track.cover}")` }}
            className="block size-[min(100cqw,100cqh)] rounded-xl bg-side bg-cover bg-center shadow-md ring-1 ring-black/10 transition-transform group-hover:scale-[1.03] group-active:scale-97 dark:ring-white/12"
          />
        </span>
        <span className="flex w-full grow shrink-0 flex-col justify-center pt-3">
          <span className="truncate text-[15px] leading-tight font-semibold min-[1800px]:text-base">{track.title}</span>
          <span className="mt-0.5 truncate text-sm text-soft">{track.artist}</span>
        </span>
      </button>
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
      className="dock-in fixed inset-x-0 bottom-3 z-50 mx-auto w-fit lg:static lg:mt-5"
    >
      <nav
        ref={lens}
        aria-label="Dock"
        onPointerMove={(e) => e.pointerType === "mouse" && mouse.set(e.clientX)}
        onPointerLeave={() => mouse.set(Infinity)}
        className="glass flex h-16 items-end gap-0.5 rounded-[1.4rem] px-1.5 pb-1.5 [--drop:0_24px_60px_-12px_rgb(0_0_0/.38)] sm:h-18 sm:gap-1.5 sm:px-2.5"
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
      {/* Being inside the dock's own glass it can't blur what is behind it, so it is more solid. */}
      <span className="glass pointer-events-none absolute bottom-[112%] left-1/2 hidden lg:block -translate-x-1/2 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap opacity-0 [--solid:.84] transition-opacity group-hover/dock:opacity-100 group-has-focus-visible/dock:opacity-100">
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
