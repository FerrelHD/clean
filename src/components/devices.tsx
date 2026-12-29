"use client";

import { ChevronLeft, ChevronRight, Lock as LockIcon, Pause, Play, X } from "lucide-react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotionConfig,
  useTransform,
  type MotionValue,
} from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getProject } from "@/data/projects";
import { tracks } from "@/lib/music";
import { pageFrame } from "@/lib/page-frame";
import { clamp, mix } from "@/lib/timeline";
import { TrafficLights } from "./icons";
import { Disc } from "./menu-bar";
import { useOS, type Device } from "./os-provider";
import { Wallpaper } from "./wallpaper";

/** The screen the page shrinks into, in pixels of the stage. `cut` is trimmed off its top. */
type Screen = { x: number; y: number; w: number; h: number; r: number; scale: number; cut: number };
type View = { kind: Device; screen: Screen };

const BAR = 44; // height of the browser's title bar

function fit(kind: Device, W: number, H: number): Screen {
  const wide = W >= 768 && W > H;
  if (kind === "web") {
    // The whole page, only smaller, with the title bar on top of it.
    const scale = Math.min(wide ? 0.8 : 0.88, (H - BAR - 40) / H);
    const [w, h] = [W * scale, H * scale];
    return { x: (W - w) / 2, y: (H - h - BAR) / 2 + BAR, w, h, r: 14, scale, cut: 0 };
  }
  const shape = {
    mac: { w: wide ? 0.6 : 0.8, ratio: 1.45, y: wide ? 0.13 : 0.26 },
    game: { w: wide ? 0.5 : 0.62, ratio: 1.25, y: 0 },
  }[kind];
  const w = W * shape.w;
  const h = wide ? w * (H / W) : w / shape.ratio;
  const y = kind === "game" ? (H - h) / 2 - H * 0.02 : H * shape.y;
  const scale = w / W;
  return { x: (W - w) / 2, y, w, h, r: 12, scale, cut: (H - h / scale) / 2 };
}

/**
 * Pressing a key in the headline shrinks the whole page into a device. One spring, `p`,
 * drives the page and the device together, so the page always sits exactly in its screen.
 * `q` follows and brings in what the device adds. Whatever clears `device` closes it.
 */
export function useDevice(stage: React.RefObject<HTMLElement | null>, beat: MotionValue<number>) {
  const { device, setDevice } = useOS();
  const calm = useReducedMotionConfig();
  const [view, setView] = useState<View | null>(null);
  const p = useMotionValue(0);
  const q = useMotionValue(0);

  const open = useCallback(
    (kind: Device) => {
      if (!stage.current) return;
      const { offsetWidth, offsetHeight } = stage.current;
      setView({ kind, screen: fit(kind, offsetWidth, offsetHeight) });
      setDevice(kind);
    },
    [stage, setDevice],
  );
  const close = useCallback(() => setDevice(null), [setDevice]);

  const shown = !!device;
  useEffect(() => {
    if (!view) return;
    let current = true;
    const spring = (visualDuration: number, bounce: number, delay = 0) =>
      calm ? { duration: 0 } : ({ type: "spring", visualDuration, bounce, delay } as const);
    const runs = shown
      ? [animate(p, 1, spring(0.38, 0.1, 0.05)), animate(q, 1, spring(0.4, 0.2, 0.55))]
      : [animate(p, 0, spring(0.32, 0)), animate(q, 0, { duration: calm ? 0 : 0.12 })];
    if (!shown) Promise.all(runs).then(() => current && setView(null));
    return () => {
      current = false;
      runs.forEach((run) => run.stop());
    };
  }, [view, shown, calm, p, q]);

  useEffect(() => {
    if (!shown) return;
    const width = window.innerWidth;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    const stop = beat.on("change", (b) => b > 0.05 && close());
    // On phones the height also changes when the address bar slides away.
    const resize = () => window.innerWidth !== width && close();
    window.addEventListener("keydown", key);
    window.addEventListener("resize", resize);
    return () => {
      stop();
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", resize);
    };
  }, [shown, beat, close]);

  const s = view?.screen;
  const scale = useTransform(p, (v) => (s ? mix(1, s.scale, v) : 1));
  const x = useTransform(p, (v) => (s ? mix(0, s.x, v) : 0));
  const y = useTransform(p, (v) => (s ? mix(0, s.y, v) - mix(0, s.cut, v) * mix(1, s.scale, v) : 0));
  const clipPath = useTransform(p, (v) => {
    if (!s) return "none";
    const cut = Math.max(0, mix(0, s.cut, v));
    const r = `${(s.r * clamp(v)) / mix(1, s.scale, v)}px`;
    return `inset(${cut}px 0px ${cut}px 0px round ${view?.kind === "web" ? `0px 0px ${r} ${r}` : r})`;
  });
  const frame = useTransform(() =>
    view?.kind === "web" && p.get() ? `translate(${x.get()}px, ${y.get()}px) scale(${scale.get()})` : "none",
  );
  useMotionValueEvent(frame, "change", (at) => pageFrame.set(at));
  return { view, open, close, p, q, page: { scale, x, y, clipPath } };
}

type Extras = { q: MotionValue<number>; screen: Screen; close: () => void };

/** The scenery behind the shrunken page, the device around it, and what appears on top. */
export function DeviceStage({
  view,
  p,
  q,
  close,
}: {
  view: View;
  p: MotionValue<number>;
  q: MotionValue<number>;
  close: () => void;
}) {
  const { t, device } = useOS();
  const { kind, screen: s } = view;
  const scale = useTransform(p, (v) => mix(1, s.scale, v) / s.scale);
  const x = useTransform(p, (v) => mix(0, s.x, v) - s.x);
  const y = useTransform(p, (v) => mix(0, s.y, v) - s.y);
  const around = { scale, x, y, transformOrigin: `${s.x}px ${s.y}px` };
  const hint = useTransform(q, (v) => (1 - v) * 30);
  const extras = { q, screen: s, close };
  return (
    <div inert={!device}>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={close}
        className={`absolute inset-0 z-25 ${kind === "web" ? "device-floor" : ""}`}
      >
        {kind !== "web" && <Wallpaper />}
      </button>
      <motion.div style={around} className="pointer-events-none absolute inset-0 z-28">
        {kind === "web" && <BrowserFrame screen={s} close={close} />}
        {kind === "mac" && <MacFrame screen={s} />}
        {kind === "game" && <ConsoleFrame screen={s} />}
      </motion.div>
      <div className="pointer-events-none absolute inset-0 z-35">
        {kind === "mac" && <Notch {...extras} />}
        {kind === "game" && <Games {...extras} />}
      </div>
      {kind !== "web" && (
        <motion.button
          type="button"
          autoFocus
          onClick={close}
          style={{ opacity: q, y: hint, x: "-50%" }}
          className="absolute bottom-[3.5svh] left-1/2 z-40 flex h-11 items-center gap-2 rounded-full bg-black/60 px-5 font-medium text-white backdrop-blur-md hover:bg-black/75"
        >
          <X className="size-4" /> {t.close}
        </motion.button>
      )}
    </div>
  );
}

function BrowserFrame({ screen: s, close }: { screen: Screen; close: () => void }) {
  const { t } = useOS();
  return (
    <div
      style={{ left: s.x, top: s.y - BAR, width: s.w, height: s.h + BAR }}
      className="device-window pointer-events-auto absolute overflow-hidden rounded-[14px] bg-panel"
    >
      <div style={{ height: BAR }} className="relative flex items-center border-b border-line px-4">
        <TrafficLights onClose={close} label={t.close} />
        <span className="absolute left-1/2 flex h-7 w-[46%] -translate-x-1/2 items-center justify-center gap-1.5 rounded-lg bg-chip text-xs text-soft">
          <LockIcon className="size-3" /> <span className="truncate">{window.location.host}</span>
        </span>
      </div>
    </div>
  );
}

const sites = ["nusantara-observatory", "tactiq", "fersya-shop"];

/** Three of my websites, on the page itself: they rise into it once it is a browser. */
export function Shelf() {
  const { t, lang, device } = useOS();
  const calm = useReducedMotionConfig();
  const on = device === "web";
  return (
    <div inert={!on} className="shelf">
      {sites.map((slug, i) => (
        <motion.div
          key={slug}
          initial={{ y: calm ? 0 : "130%", opacity: 0 }}
          animate={{ y: on || calm ? 0 : "40%", opacity: on ? 1 : 0 }}
          transition={
            on && !calm
              ? { y: { type: "spring", visualDuration: 0.42, bounce: 0.2, delay: 0.6 + i * 0.1 }, opacity: { duration: 0.01, delay: 0.6 + i * 0.1 } }
              : { duration: calm ? 0 : 0.14 }
          }
          className="min-w-0 flex-1 max-md:last:hidden"
        >
          <Link
            href={`/${lang}/work/${slug}`}
            scroll={false}
            data-cursor={t.cursor.view}
            className="group pointer-events-auto block overflow-hidden rounded-2xl bg-panel shadow-[0_0_0_1px_var(--line),0_14px_34px_-12px_rgb(0_0_0/.35)] max-md:rounded-xl"
          >
            <Image
              src={`/projects/${slug}.webp`}
              alt={getProject(slug)?.title ?? ""}
              width={512}
              height={320}
              sizes="(min-width: 768px) 22vw, 45vw"
              className="aspect-[16/10] object-cover object-top transition-transform duration-500 group-hover:scale-104"
            />
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

function MacFrame({ screen: s }: { screen: Screen }) {
  const rim = s.w * 0.017;
  const lid = s.w + rim * 2;
  return (
    <>
      <div
        style={{
          left: s.x - rim,
          top: s.y - rim,
          width: lid,
          height: s.h + rim * 2.6,
          borderRadius: `${rim + 12}px ${rim + 12}px 6px 6px`,
        }}
        className="absolute bg-[#0c0c0e] shadow-[0_0_0_2px_#8d8d93,0_30px_60px_-10px_rgb(0_0_0/.5)]"
      />
      <div
        style={{ left: s.x - s.w * 0.085, top: s.y + s.h + rim * 1.6, width: s.w * 1.17, height: s.w * 0.028 }}
        className="absolute rounded-t-[3px] rounded-b-[1.4rem] bg-linear-to-b from-[#e3e3e7] via-[#b9b9bf] to-[#77777e] shadow-[0_24px_40px_-8px_rgb(0_0_0/.55)]"
      >
        <span className="absolute top-0 left-1/2 h-[42%] w-[15%] -translate-x-1/2 rounded-b-lg bg-[#94949b]" />
      </div>
    </>
  );
}

/** The notch grows into NotchFlow, my Mac app. Its play button is the site's real player. */
function Notch({ q, screen: s }: Extras) {
  const { t, lang, music } = useOS();
  const small = { w: s.w * 0.15, h: s.w * 0.024 };
  const big = { w: Math.min(s.w * 0.94, Math.max(300, s.w * 0.5)), h: 132 };
  const width = useTransform(q, (v) => mix(small.w, big.w, v));
  const height = useTransform(q, (v) => Math.max(small.h, mix(small.h, big.h, v)));
  const left = useTransform(width, (w) => s.x + (s.w - w) / 2);
  const radius = useTransform(q, (v) => `0px 0px ${mix(8, 26, clamp(v))}px ${mix(8, 26, clamp(v))}px`);
  const inside = useTransform(q, [0.55, 1], [0, 1]);
  // The notch belongs to the screen, so it only shows once the page has settled into it.
  const there = useTransform(q, [0, 0.06], [0, 1]);
  const track = tracks[music.index];
  const Icon = music.playing ? Pause : Play;
  return (
    <motion.div
      style={{ left, top: s.y - 1, width, height, borderRadius: radius, opacity: there }}
      className="pointer-events-auto absolute overflow-hidden bg-[#0c0c0e] text-white shadow-[0_18px_40px_-12px_rgb(0_0_0/.6)]"
    >
      <motion.div style={{ opacity: inside, width: big.w, x: "-50%" }} className="absolute top-0 left-1/2 p-4">
        <div className="flex items-center gap-3">
          <Disc index={music.index} on={music.playing} className="size-13" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-semibold">{track.title}</p>
            <p className="mt-0.5 truncate text-sm text-white/60">{track.artist}</p>
          </div>
          <span className="bars hidden h-4 items-center gap-[3px] sm:flex" data-on={music.playing}>
            <i />
            <i />
            <i />
            <i />
          </span>
          <button
            type="button"
            onClick={music.toggle}
            data-cursor={music.playing ? t.cursor.pause : t.cursor.play}
            aria-label={`${music.playing ? t.pause : t.play}: ${track.title}`}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-white/14 hover:bg-white/24"
          >
            <Icon className="size-4.5 fill-current" />
          </button>
        </div>
        <Link
          href={`/${lang}/work/notchflow`}
          scroll={false}
          data-cursor={t.cursor.view}
          className="mt-2.5 flex h-9 items-center justify-between rounded-full bg-white/10 px-4 text-sm font-medium hover:bg-white/18"
        >
          <span className="truncate">{t.hero.notch}</span>
          <ChevronRight className="size-4 shrink-0" />
        </Link>
      </motion.div>
    </motion.div>
  );
}

const grip = (s: Screen) => Math.min(s.w * 0.24, s.x * 0.92);

function ConsoleFrame({ screen: s }: { screen: Screen }) {
  const side = grip(s);
  const edge = s.h * 0.1;
  return (
    <div
      style={{
        left: s.x - side,
        top: s.y - edge,
        width: s.w + side * 2,
        height: s.h + edge * 2,
        borderRadius: Math.min(side * 0.7, s.h * 0.34),
      }}
      className="absolute bg-linear-to-b from-[#3b3a52] to-[#1b1a29] shadow-[inset_0_2px_1px_rgb(255_255_255/.28),inset_0_-6px_10px_rgb(0_0_0/.4),0_34px_60px_-12px_rgb(0_0_0/.55)]"
    >
      <span
        style={{ left: side - 9, top: edge - 9, width: s.w + 18, height: s.h + 18 }}
        className="absolute rounded-[20px] bg-[#0b0b10]"
      />
    </div>
  );
}

const games = ["street-rush", "gunung-gede"];

/** The console's menu. Arrow keys, its own pad and the pointer all work. */
function Games({ q, screen: s, close }: Extras) {
  const { t, lang } = useOS();
  const router = useRouter();
  const [at, setAt] = useState(0);
  const side = grip(s);
  const enter = useCallback(
    () => router.push(`/${lang}/work/${games[at]}`, { scroll: false }),
    [router, lang, at],
  );
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      setAt(e.key === "ArrowRight" ? 1 : 0);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const rise = useTransform(q, (v) => (1 - v) * 40);
  const pad = "pointer-events-auto absolute grid place-items-center text-white transition active:scale-90";
  const cross = side * 0.62;
  const button = Math.max(26, side * 0.3);
  return (
    <>
      <motion.div
        style={{ left: s.x, top: s.y, width: s.w, height: s.h, opacity: q }}
        className="pointer-events-auto absolute flex flex-col justify-center overflow-hidden rounded-xl bg-linear-to-br from-[#2a1250] via-[#151433] to-[#0b1a33] text-white"
      >
        <motion.div style={{ y: rise }} className="flex items-center justify-center gap-[4%] px-[5%]">
          {games.map((slug, i) => (
            <Link
              key={slug}
              href={`/${lang}/work/${slug}`}
              scroll={false}
              data-cursor={t.cursor.play}
              onPointerEnter={() => setAt(i)}
              onFocus={() => setAt(i)}
              className={`block flex-1 transition duration-300 ${at === i ? "scale-106" : "scale-92 opacity-55"}`}
            >
              <Image
                src={`/projects/${slug}.webp`}
                alt=""
                width={512}
                height={320}
                sizes="(min-width: 768px) 24vw, 32vw"
                className={`aspect-[16/11] rounded-lg object-cover sm:rounded-xl ${at === i ? "ring-3 ring-[#ffc42e]" : ""}`}
              />
              <span className="mt-2 block truncate text-center text-[clamp(.6rem,1.2vw,1rem)] font-semibold">
                {getProject(slug)?.title}
              </span>
            </Link>
          ))}
        </motion.div>
      </motion.div>
      <motion.div style={{ opacity: q }}>
        <span
          style={{ left: s.x - side / 2 - cross / 2 - 4, top: s.y + s.h / 2 - cross / 2, width: cross, height: cross }}
          className="absolute"
        >
          <span className="absolute inset-x-0 top-1/3 h-1/3 rounded-md bg-[#0f0e18]" />
          <span className="absolute inset-y-0 left-1/3 w-1/3 rounded-md bg-[#0f0e18]" />
          <button type="button" aria-label={t.prev} onClick={() => setAt(0)} className={`${pad} inset-y-0 left-0 w-1/2`}>
            <ChevronLeft className="mr-auto size-4 opacity-70" />
          </button>
          <button type="button" aria-label={t.next} onClick={() => setAt(1)} className={`${pad} inset-y-0 right-0 w-1/2`}>
            <ChevronRight className="ml-auto size-4 opacity-70" />
          </button>
        </span>
        <button
          type="button"
          aria-label={`${t.play}: ${getProject(games[at])?.title}`}
          onClick={enter}
          style={{ left: s.x + s.w + side / 2 - button * 0.1 + 4, top: s.y + s.h / 2 - button * 1.1, width: button, height: button }}
          className={`${pad} rounded-full bg-[#e8281b] text-sm font-bold shadow-[0_4px_0_#8d140b]`}
        >
          A
        </button>
        <button
          type="button"
          aria-label={t.close}
          onClick={close}
          style={{ left: s.x + s.w + side / 2 - button * 0.9 + 4, top: s.y + s.h / 2 + button * 0.1, width: button, height: button }}
          className={`${pad} rounded-full bg-[#ffc42e] text-sm font-bold text-[#3b2b00] shadow-[0_4px_0_#a87a07]`}
        >
          B
        </button>
      </motion.div>
    </>
  );
}
