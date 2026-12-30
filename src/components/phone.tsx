"use client";

import { Pause, Play } from "lucide-react";
import { animate, motion, useMotionValue, useReducedMotionConfig, useTransform, type MotionValue } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { tracks } from "@/lib/music";
import { flown, PAD, PHONE, ROW, type Flown, type phoneBox } from "@/lib/phone-frame";
import { clamp, mix } from "@/lib/timeline";
import { AppIcon, type AppIconId } from "./icons";
import { Disc } from "./menu-bar";
import { useNow, useOS, type Device } from "./os-provider";
import { Wallpaper } from "./wallpaper";

type Box = ReturnType<typeof phoneBox>;

/** The page itself, narrowing into the phone while its background turns into the wallpaper. */
export function PhoneBody({ box, p, on, W, H }: { box: Box; p: MotionValue<number>; on: boolean; W: number; H: number }) {
  const calm = useReducedMotionConfig();
  const left = useTransform(p, (v) => mix(0, box.x, v));
  const top = useTransform(p, (v) => mix(0, box.y, v));
  const width = useTransform(p, (v) => mix(W, box.w, v));
  const height = useTransform(p, (v) => mix(H, box.h, v));
  const rim = useTransform(p, (v) => PHONE.rim * box.u * clamp(v));
  const borderRadius = useTransform(p, (v) => 58 * box.u * clamp(v * 1.4));
  const inner = useTransform(borderRadius, (r) => r * 0.86);
  const blank = useMotionValue(1);
  useEffect(() => {
    const run = animate(blank, on ? 0 : 1, { duration: calm ? 0 : 0.2, delay: on || calm ? 0 : 0.06, ease: "linear" });
    return () => run.stop();
  }, [on, calm, blank]);
  return (
    <motion.div style={{ left, top, width, height, borderRadius, padding: rim }} className="phone-body absolute">
      <motion.div style={{ borderRadius: inner }} className="relative size-full overflow-hidden">
        <Wallpaper />
        <motion.div style={{ opacity: blank }} className="absolute inset-0 bg-linear-to-b from-(--bg-top) to-bg" />
      </motion.div>
    </motion.div>
  );
}

/** Things appear on the screen one after another, and leave it all at once. */
const pop = (on: boolean, delay: number, from = 0.5) => ({
  initial: { opacity: 0, scale: from },
  animate: on ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 },
  transition: on
    ? { opacity: { duration: 0.14, delay }, scale: { type: "spring", visualDuration: 0.3, bounce: 0.25, delay } as const }
    : { duration: 0.12 },
});

/** The phone's screen. The apps of the first row are the photo and the keys of the headline. */
export function PhoneScreen({
  box,
  on,
  close,
  swap,
}: {
  box: Box;
  on: boolean;
  close: () => void;
  swap: (device: Device) => void;
}) {
  const { t, lang, goTo, openApp } = useOS();
  const now = useNow();
  const time = (o: Intl.DateTimeFormatOptions) => (now ? new Intl.DateTimeFormat(lang, o).format(now) : "");
  const run = (id?: AppIconId) => () => {
    goTo("work");
    if (id) openApp(id as Parameters<typeof openApp>[0]);
  };
  const first: Record<Flown, () => void> = {
    photo: () => goTo("about"),
    web: () => swap("web"),
    phone: close,
    game: () => swap("game"),
  };
  const second = [
    { id: "photos", label: t.photos, act: run("photos") },
    { id: "notes", label: t.notes, act: run("notes") },
    { id: "terminal", label: t.terminal, act: run("terminal") },
    { id: "leclerc", label: "Leclerc", href: "charles-leclerc" },
  ] as const;
  const dock = [
    { id: "work", label: t.folder, act: run() },
    { id: "chat", label: t.nav.chat, act: () => goTo("chat") },
    { id: "music", label: t.music, act: run("music") },
    { id: "notchflow", label: "NotchFlow", href: "notchflow" },
  ] as const;
  const side = PHONE.rim + PAD;
  const icon = "phone-app block size-[62px] rounded-[15px]";

  const app = (a: (typeof second)[number] | (typeof dock)[number], delay: number, named: boolean) => {
    const inside = (
      <>
        <span className={icon}>
          <AppIcon id={a.id} className="size-full scale-[1.15]" />
        </span>
        {named && <span className="phone-name">{a.label}</span>}
      </>
    );
    return (
      <motion.div key={a.id} {...pop(on, delay)}>
        {"href" in a ? (
          <Link href={`/${lang}/work/${a.href}`} scroll={false} aria-label={a.label} data-cursor={t.cursor.view} className="block">
            {inside}
          </Link>
        ) : (
          <button type="button" onClick={a.act} aria-label={a.label} data-cursor={t.cursor.open} className="block">
            {inside}
          </button>
        )}
      </motion.div>
    );
  };

  return (
    <div
      style={{ left: box.x, top: box.y, width: PHONE.w, height: PHONE.h, transform: `scale(${box.u})` }}
      className="pointer-events-auto absolute origin-top-left text-white"
    >
      <motion.div {...pop(on, 0.34, 1)} aria-hidden className="absolute inset-x-9 top-6 flex items-center justify-between font-semibold">
        <span className="text-[15px] tabular-nums">{time({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}</span>
        <svg viewBox="0 0 46 12" className="h-3 fill-current">
          <path d="M0 8.500h3V12H0zM4.500 6h3v6h-3zM9 3h3v9H9zM13.500 0h3v12h-3z" />
          <rect x="22" y=".5" width="20" height="11" rx="3.500" fill="none" stroke="currentColor" opacity=".5" />
          <rect x="24" y="2.500" width="13" height="7" rx="1.800" />
          <path d="M43.500 4v4c1.500-.5 1.500-3.500 0-4z" opacity=".6" />
        </svg>
      </motion.div>
      <Island on={on} />

      <div style={{ insetInline: side }} className="absolute top-[69px] grid grid-cols-2 gap-3.5">
        <motion.div {...pop(on, 0.36)}>
          <button
            type="button"
            aria-label={`${t.maps}: Depok`}
            data-cursor={t.cursor.open}
            onClick={() => {
              goTo("work");
              openApp("maps");
            }}
            className="block w-full"
          >
            <span className="phone-widget phone-app block">
              <svg viewBox="0 0 100 100" className="size-full dark:brightness-75">
                <rect width="100" height="100" fill="#f2ede2" />
                <path d="M-5 72C24 52 42 95 105 62" stroke="#a5d0f3" strokeWidth="12" fill="none" />
                <path d="M18-5l26 110M72-5l-9 110M-5 30l110-9" stroke="#fff" strokeWidth="5" />
                <path d="M-5 52l45-6M56 50l49 4M44-5l4 50" stroke="#fff" strokeWidth="2.500" />
                <circle cx="52" cy="46" r="13" fill="#0a7cff" opacity=".2" />
                <circle cx="52" cy="46" r="5.500" fill="#0a7cff" stroke="#fff" strokeWidth="2.500" />
              </svg>
              <span className="absolute top-2.5 left-2.5 rounded-[9px] bg-panel/90 px-2 py-0.5 text-xs font-semibold text-ink">
                Depok
              </span>
            </span>
          </button>
        </motion.div>
        <motion.div aria-hidden {...pop(on, 0.43)} className="phone-widget bg-panel p-3.5 text-ink">
          {now && <Calendar now={new Date(now)} day={time({ weekday: "long" })} />}
        </motion.div>
      </div>

      <div style={{ left: side, right: side, top: ROW }} className="absolute flex justify-between">
        {flown.map((name, i) => (
          <button
            key={name}
            type="button"
            onClick={first[name]}
            aria-label={t.hero.apps[i]}
            data-cursor={t.cursor.open}
            className="block"
          >
            <span data-slot={name === "photo" ? "app" : undefined} className="block size-[62px]" />
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: on ? 1 : 0 }}
              transition={{ duration: 0.12, delay: on ? 0.4 : 0 }}
              className="phone-name"
            >
              {t.hero.apps[i]}
            </motion.span>
          </button>
        ))}
      </div>
      <div style={{ left: side, right: side, top: ROW + 96 }} className="absolute flex justify-between">
        {second.map((a, i) => app(a, 0.52 + i * 0.05, true))}
      </div>

      <motion.div
        {...pop(on, 0.74, 0.86)}
        style={{ insetInline: PHONE.rim + 12 }}
        className="absolute bottom-[31px] flex h-[88px] items-center justify-evenly rounded-[32px] bg-white/30 backdrop-blur-md dark:bg-black/35"
      >
        {dock.map((a, i) => app(a, 0.8 + i * 0.05, false))}
      </motion.div>
      <motion.button
        type="button"
        autoFocus
        onClick={close}
        aria-label={t.close}
        data-cursor={t.cursor.close}
        {...pop(on, 0.4, 0.8)}
        className="phone-bar"
      />
    </div>
  );
}

function Calendar({ now, day }: { now: Date; day: string }) {
  const [y, m, today] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const blanks = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  return (
    <>
      <span className="block text-[13px] leading-4 font-semibold text-[#d5251b] dark:text-[#ff6a5e]">{day}</span>
      <span className="block text-[34px] leading-9 tracking-tight">{today}</span>
      <span className="mt-1.5 grid grid-cols-7 gap-x-2 gap-y-[5px]">
        {Array.from({ length: blanks + days }, (_, i) => {
          const d = i - blanks + 1;
          const look = d < 1 ? "" : d === today ? "bg-[#e0261b]" : d < today ? "bg-ink/35" : "bg-ink/15";
          return <i key={i} className={`size-[7px] rounded-full ${look}`} />;
        })}
      </span>
    </>
  );
}

const small = { width: 124, height: 32, borderRadius: 16 };
const large = { width: 312, height: 78, borderRadius: 39 };

/** The Dynamic Island, with NotchFlow in it: at the site's real player. It introduces itself once. */
function Island({ on }: { on: boolean }) {
  const { t, music } = useOS();
  const calm = useReducedMotionConfig();
  const [wide, setWide] = useState(false);
  const held = useRef(false);
  const track = tracks[music.index];
  const Icon = music.playing ? Pause : Play;

  useEffect(() => {
    if (!on) return;
    const show = setTimeout(() => setWide(true), 1500);
    const hide = setTimeout(() => !held.current && setWide(false), 4700);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [on]);

  const hold = (e: React.SyntheticEvent) => {
    held.current = true;
    if (e.type === "pointerenter") setWide(true);
  };
  const release = () => {
    held.current = false;
    setWide(false);
  };
  const layer = (shown: boolean) => ({
    initial: false as const,
    animate: { opacity: shown ? 1 : 0 },
    transition: { duration: calm ? 0 : 0.14, delay: shown && !calm ? 0.12 : 0 },
  });
  return (
    <motion.div {...pop(on, 0.32, 0.7)} className="absolute inset-x-0 top-5 z-10 flex justify-center">
      <motion.div
        role="group"
        aria-label={t.nowPlaying}
        initial={false}
        animate={wide && on ? large : small}
        transition={{ type: "spring", visualDuration: 0.38, bounce: 0.22 }}
        onPointerEnter={hold}
        onPointerLeave={release}
        onFocus={hold}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && release()}
        className="relative overflow-hidden bg-black"
      >
        <motion.button
          type="button"
          inert={wide}
          aria-expanded={wide}
          aria-label={`${t.openPlayer}: ${track.title}`}
          onClick={() => setWide(true)}
          {...layer(!wide)}
          className="absolute inset-0 flex items-center justify-between px-2"
        >
          <AppIcon id="notchflow" className="size-6" />
          <span className="bars mr-1 flex h-3 items-center gap-0.5" data-on={music.playing}>
            <i />
            <i />
            <i />
          </span>
        </motion.button>
        <motion.div
          inert={!wide}
          {...layer(wide)}
          className="absolute top-0 left-1/2 flex h-[78px] w-[312px] -translate-x-1/2 items-center gap-3 px-4"
        >
          <Disc index={music.index} on={music.playing} className="size-12" />
          <span className="min-w-0 flex-1 leading-tight">
            <b className="block truncate text-sm font-semibold">{track.title}</b>
            <span className="block truncate text-xs text-white/65">{track.artist}</span>
          </span>
          <AppIcon id="notchflow" className="size-8" />
          <button
            type="button"
            onClick={music.toggle}
            data-cursor={music.playing ? t.cursor.pause : t.cursor.play}
            aria-label={`${music.playing ? t.pause : t.play}: ${track.title}`}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-white/16 hover:bg-white/26"
          >
            <Icon className="size-4 fill-current" />
          </button>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
