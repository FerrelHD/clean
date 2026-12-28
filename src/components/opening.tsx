"use client";

import { Moon, Sun } from "lucide-react";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef } from "react";
import type { LogoId } from "@/data/logos";
import { projects } from "@/data/projects";
import { site } from "@/data/site";
import { beatSize, clamp, mix, ramp, track } from "@/lib/timeline";
import { AppIcon, LogoTile } from "./icons";
import { Avatar } from "./menu-bar";
import { useNow, useOS } from "./os-provider";

export function useBeat() {
  const { scrollY } = useScroll();
  return useTransform(scrollY, (y) => (y ? y / beatSize() : 0));
}

type Scene = { beat: MotionValue<number> };

export function Wallpaper({ beat }: Scene) {
  const opacity = useTransform(beat, (b) => Math.max(1 - ramp(0.4, 0.8, b), ramp(3.4, 3.7, b)));
  return (
    <motion.div className="fixed inset-0 -z-10" style={{ opacity }}>
      <Image
        src="/wallpaper.webp"
        alt=""
        fill
        sizes="(orientation: portrait) 160vh, 100vw"
        loading="eager"
        fetchPriority="high"
        className="object-cover transition-[filter] duration-700 max-sm:object-[72%_50%] dark:brightness-[.38] dark:saturate-[.8]"
      />
    </motion.div>
  );
}

export function Opening({ beat }: Scene) {
  return (
    <div className="track" style={{ "--track": track } as React.CSSProperties}>
      <div id="stage" className="sticky top-0 h-svh overflow-clip">
        <Lock beat={beat} />
        <Hello beat={beat} />
        <Intro beat={beat} />
        <Ask beat={beat} />
        <OpenFolder beat={beat} />
      </div>
    </div>
  );
}

const useVisibility = (opacity: MotionValue<number>) =>
  useTransform(opacity, (o) => (o > 0.01 ? "visible" : "hidden"));

function Lock({ beat }: Scene) {
  const { t, lang, goTo } = useOS();
  const now = useNow();
  const opacity = useTransform(beat, (b) => 1 - ramp(0.3, 0.6, b));
  const y = useTransform(beat, (b) => -140 * ramp(0, 0.6, b));
  const visibility = useVisibility(opacity);
  const format = (o: Intl.DateTimeFormatOptions) =>
    now ? new Intl.DateTimeFormat(lang, o).format(now) : "\u00a0";
  return (
    <motion.section
      style={{ opacity, visibility }}
      className="absolute inset-0 flex flex-col items-center px-4 pt-[11svh] pb-[7svh] text-center text-white"
    >
      <motion.div style={{ y }} className="[text-shadow:0_2px_24px_rgb(0_30_90/.4)]">
        <p className="text-lg font-medium sm:text-2xl">
          {format({ weekday: "long", month: "long", day: "numeric" })}
        </p>
        <p className="text-[clamp(6rem,17vw,14.5rem)] leading-[1.02] font-semibold tracking-[-.04em] tabular-nums">
          {format({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).replace(".", ":")}
        </p>
      </motion.div>
      <motion.button
        type="button"
        onClick={() => goTo("message")}
        initial={{ y: 40, scale: 0.94 }}
        animate={{ y: 0, scale: 1 }}
        transition={{ type: "spring", delay: 1.1, bounce: 0.35 }}
        className="group mt-[8svh] flex w-full max-w-[29rem] items-center gap-3.5 rounded-[1.7rem] bg-white/70 p-4 text-left text-[#1d1d1f] shadow-[0_12px_40px_-12px_rgb(0_0_0/.4)] backdrop-blur-xl backdrop-saturate-150"
      >
        <span className="relative">
          <Avatar className="size-13" />
          <AppIcon id="chat" className="absolute -right-1.5 -bottom-1 size-6" />
        </span>
        <span className="flex-1">
          <span className="flex items-baseline justify-between font-semibold">
            {site.name} <span className="text-sm font-normal opacity-70">{t.now}</span>
          </span>
          <span className="block">{t.hey}</span>
        </span>
      </motion.button>
      <div className="mt-auto flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={() => goTo("work")}
          className="h-11 rounded-full bg-black/50 px-6 font-medium backdrop-blur-md transition-colors hover:bg-black/65"
        >
          {t.skip}
        </button>
        <p className="text-sm font-medium [text-shadow:0_1px_6px_rgb(0_0_0/.8)]">{t.hint}</p>
      </div>
    </motion.section>
  );
}

/** A message that pops in around the beat `at`. */
function Pop({
  beat,
  at,
  me,
  children,
}: Scene & { at: number; me?: boolean; children: React.ReactNode }) {
  const p = useTransform(beat, (b) => ramp(at, at + 0.12, b));
  const scale = useTransform(p, (v) => 0.6 + v * 0.4);
  return (
    <motion.div style={{ opacity: p, scale, originX: me ? 1 : 0, originY: 1 }}>{children}</motion.div>
  );
}

function Hello({ beat }: Scene) {
  const { t } = useOS();
  const opacity = useTransform(beat, (b) => ramp(0.5, 0.66, b) * (1 - ramp(1.12, 1.25, b)));
  const visibility = useVisibility(opacity);
  return (
    <motion.section
      style={{ opacity, visibility }}
      className="absolute inset-0 mx-auto flex max-w-3xl flex-col items-center px-5 pt-[9svh]"
    >
      <Contact label={t.online} />
      <div className="mt-[8svh] w-full space-y-3 text-xl sm:text-2xl">
        <Pop beat={beat} at={0.62}>
          <p className="bubble" data-tail>
            {t.hey}
          </p>
        </Pop>
        <Pop beat={beat} at={0.8} me>
          <p className="bubble" data-me data-tail>
            {t.who}
          </p>
        </Pop>
      </div>
    </motion.section>
  );
}

/** The avatar, name and status shown at the top of a conversation. */
export function Contact({ label, happy }: { label: string; happy?: boolean }) {
  return (
    <div className="group flex flex-col items-center">
      <Avatar className="size-24" happy={happy} />
      <p className="mt-2 text-xl font-semibold">{site.name}</p>
      <p className="flex items-center gap-1.5 text-sm text-soft">
        <span className="size-2 rounded-full bg-[#2fc552]" /> {label}
      </p>
    </div>
  );
}

// Positions are percentages of the stage.
const tools: { id: LogoId; wide: [number, number]; narrow: [number, number]; tilt: number }[] = [
  { id: "react", wide: [9, 17], narrow: [80, 14], tilt: -9 },
  { id: "threedotjs", wide: [62, 14], narrow: [58, 88], tilt: 7 },
  { id: "swift", wide: [90, 27], narrow: [87, 78], tilt: 11 },
  { id: "laravel", wide: [82, 85], narrow: [18, 90], tilt: -8 },
];
const TILE = 60;

function Intro({ beat }: Scene) {
  const { t } = useOS();
  const root = useRef<HTMLElement>(null);
  const opacity = useTransform(beat, (b) => ramp(1.2, 1.28, b) * (1 - ramp(2.62, 2.78, b)));
  const visibility = useVisibility(opacity);
  const words = useMemo(() => t.intro.split(" "), [t]);

  // About a hundred letters move at once, so this writes styles directly instead of
  // giving every letter its own motion value.
  const paint = useCallback((b: number) => {
    const el = root.current;
    if (!el || b < 1 || b > 3) return;
    const letters = el.querySelectorAll<HTMLElement>("[data-letter]");
    letters.forEach((node, i) => {
      const at = i / letters.length;
      const seen = ramp(1.2 + at * 0.22, 1.36 + at * 0.22, b);
      const ink = clamp((b - 1.62 - at * 0.72) / 0.07);
      const n = Number(node.dataset.wobble ?? 0);
      const wobble = n ? 1 - ink : 0;
      const y = (1 - seen) * 22 + Math.sin(n * 1.7) * 9 * wobble;
      node.style.opacity = String(seen);
      node.style.color = `color-mix(in srgb, var(--ink) ${ink * 100}%, var(--ghost))`;
      node.style.transform = `translateY(${y}px) rotate(${Math.cos(n * 2.1) * 24 * wobble}deg)`;
    });
    el.style.setProperty("--in", String(ramp(1.24, 1.44, b)));
    el.style.setProperty("--grow", String(ramp(1.6, 1.82, b)));
    el.dataset.on = String(b > 2.4);

    const box = el.querySelector("[data-box]")?.getBoundingClientRect();
    if (!box) return;
    const stage = el.getBoundingClientRect();
    el.querySelectorAll<HTMLElement>("[data-tile]").forEach((node, i) => {
      const tool = tools[i];
      const [x, y] = stage.width < 1024 ? tool.narrow : tool.wide;
      const go = ramp(1.84 + i * 0.035, 2.02 + i * 0.035, b);
      const toX = box.left - stage.left + box.width * (i % 2 ? 0.71 : 0.29);
      const toY = box.top - stage.top + box.height * (i > 1 ? 0.71 : 0.29);
      const cx = mix((x / 100) * stage.width, toX, go);
      const cy = mix((y / 100) * stage.height, toY, go) - Math.sin(go * Math.PI) * 50;
      const scale = ramp(1.36, 1.52, b) * mix(1, (box.width * 0.38) / TILE, go);
      node.style.transform = `translate(${cx - TILE / 2}px, ${cy - TILE / 2}px) rotate(${tool.tilt * (1 - go)}deg) scale(${scale})`;
    });
  }, []);
  useMotionValueEvent(beat, "change", paint);
  useEffect(() => {
    const repaint = () => paint(beat.get());
    repaint();
    window.addEventListener("resize", repaint);
    return () => window.removeEventListener("resize", repaint);
  }, [beat, paint, words]);

  return (
    <motion.section
      ref={root}
      style={{ opacity, visibility }}
      className="group/intro absolute inset-0 grid place-items-center px-5 sm:px-10"
    >
      <p className="sr-only">{t.introPlain}</p>
      <p
        aria-hidden
        className="max-w-[17.5em] text-[clamp(2rem,1.25rem+3.4vw,4.35rem)] leading-[1.36] font-semibold tracking-[-.035em]"
      >
        {words.map((word, w) => {
          if (word === "[time]") return <TimeWidget key={w} />;
          if (word === "[tools]")
            return (
              <span
                key={w}
                data-box
                className="mr-[.24em] inline-block size-[1.16em] rounded-[24%] relative -top-[.06em] bg-ink/12 align-middle opacity-(--in)"
              />
            );
          if (word === "[toggle]")
            return (
              <span
                key={w}
                className="mr-[.24em] inline-block h-[.96em] w-[1.6em] rounded-full bg-ink/15 relative -top-[.06em] p-[.07em] align-middle opacity-(--in) transition-colors duration-300 group-data-[on=true]/intro:bg-[#30d158]"
              >
                <span className="block aspect-square h-full rounded-full bg-white shadow-md transition-transform duration-300 group-data-[on=true]/intro:translate-x-[.64em]" />
              </span>
            );
          const wobbly = word.startsWith("~");
          return (
            <span key={w} className="mr-[.24em] inline-block whitespace-nowrap">
              {[...word.replace("~", "")].map((char, c) => (
                <span
                  key={c}
                  data-letter
                  data-wobble={wobbly ? c + 1 : undefined}
                  className="inline-block opacity-0"
                >
                  {char}
                </span>
              ))}
            </span>
          );
        })}
      </p>
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {tools.map(({ id }) => (
          <span key={id} data-tile className="absolute top-0 left-0 [transform:scale(0)]">
            <LogoTile id={id} className="size-15 shadow-[0_10px_22px_-6px_rgb(0_0_0/.45)]" />
          </span>
        ))}
      </div>
    </motion.section>
  );
}

const isDay = (hour: number) => hour >= 6 && hour < 18;

/** Real local time in Depok, with the next few hours of day and night. */
function TimeWidget() {
  const now = useNow();
  const time = now
    ? new Intl.DateTimeFormat("en", {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone: site.timeZone,
      }).format(now)
    : "12:00";
  const hour = parseInt(time);
  return (
    <span
      className={`mr-[.24em] inline-flex h-[1.2em] items-center gap-[.14em] overflow-hidden rounded-[.28em] bg-linear-to-b px-[.16em] align-middle relative -top-[.06em] tracking-normal text-white opacity-(--in) shadow-lg ${isDay(hour) ? "from-[#1c62c4] to-[#6aaef0]" : "from-[#111a3c] to-[#3a4f8f]"}`}
      style={{ width: "calc(1.36em + var(--grow, 0) * 2.62em)" }}
    >
      <span className="w-[1.04em] shrink-0 whitespace-nowrap">
        <span className="block text-[.18em] leading-tight font-semibold">{site.city}</span>
        <span className="block text-[.37em] leading-tight font-medium tabular-nums">{time}</span>
        <span className="block text-[.15em] leading-tight font-medium opacity-90">GMT+7</span>
      </span>
      {[1, 2, 3, 4, 5].map((i) => {
        const h = (hour + i) % 24;
        const Icon = isDay(h) ? Sun : Moon;
        return (
          <span key={i} className="flex w-[.36em] shrink-0 flex-col items-center gap-[.07em]">
            <span className="text-[.16em] leading-none font-semibold tabular-nums">
              {String(h).padStart(2, "0")}
            </span>
            <Icon className="size-[.27em] fill-[#ffe08a] text-[#ffe08a]" />
          </span>
        );
      })}
    </span>
  );
}

function Ask({ beat }: Scene) {
  const { t } = useOS();
  const opacity = useTransform(beat, (b) => ramp(2.78, 2.84, b) * (1 - ramp(3.16, 3.24, b)));
  const visibility = useVisibility(opacity);
  return (
    <motion.section
      style={{ opacity, visibility }}
      className="absolute inset-0 mx-auto flex max-w-3xl flex-col justify-center gap-4 px-5 text-xl sm:text-2xl"
    >
      <Pop beat={beat} at={2.8} me>
        <p className="bubble" data-me data-tail>
          {t.ask}
        </p>
      </Pop>
      <Pop beat={beat} at={2.96}>
        <span className="bubble typing flex! gap-1.5 py-4!" data-tail aria-hidden>
          <i />
          <i />
          <i />
        </span>
      </Pop>
    </motion.section>
  );
}

const flights = [
  { x: -0.36, y: -0.02, r: 9 },
  { x: -0.29, y: -0.29, r: -13 },
  { x: -0.1, y: -0.36, r: 6 },
  { x: 0.1, y: -0.33, r: -6 },
  { x: 0.29, y: -0.3, r: 14 },
  { x: 0.36, y: -0.03, r: -9 },
];

function OpenFolder({ beat }: Scene) {
  const { t, goTo } = useOS();
  const shown = useTransform(beat, (b) => ramp(3.2, 3.36, b) * (1 - ramp(3.84, 3.98, b)));
  const visibility = useVisibility(shown);
  const scale = useTransform(beat, (b) => mix(0.7, 1, ramp(3.2, 3.36, b)) + ramp(3.84, 3.98, b) * 0.3);
  const lid = useTransform(beat, (b) => -38 * ramp(3.42, 3.6, b));
  const label = useTransform(beat, (b) => (b > 3.52 ? "#ffffff" : "var(--ink)"));
  return (
    <motion.section
      style={{ opacity: shown, scale, visibility }}
      className="absolute inset-0 grid place-items-center"
    >
      {flights.map((f, i) => (
        <FlyingCard key={i} beat={beat} index={i} {...f} />
      ))}
      <button type="button" onClick={() => goTo("work")} className="relative mt-[12svh] w-60 sm:w-88">
        <span className="block h-7 w-[36%] rounded-t-2xl bg-[#3b9fe0]" />
        <span className="block h-44 rounded-tr-2xl rounded-b-2xl bg-[#3b9fe0] sm:h-60" />
        <span className="absolute inset-x-0 top-11 bottom-9 [perspective:700px]">
          <motion.span
            style={{ rotateX: lid, originY: 1 }}
            className="block h-full rounded-2xl bg-linear-to-b from-[#8fd3fb] to-[#5fb9f3] shadow-[0_-3px_12px_rgb(0_60_120/.18)]"
          />
        </span>
        <motion.span style={{ color: label }} className="mt-3 block h-6 font-semibold">
          {t.folder}
        </motion.span>
      </button>
    </motion.section>
  );
}

function FlyingCard({
  beat,
  index,
  x,
  y,
  r,
}: Scene & { index: number; x: number; y: number; r: number }) {
  const go = useTransform(beat, (b) => ramp(3.44 + index * 0.025, 3.68 + index * 0.025, b));
  const left = useTransform(go, (g) => `${50 + x * 100 * g}%`);
  const top = useTransform(go, (g) => `${mix(58, 50 + y * 100, g)}%`);
  const rotate = useTransform(go, (g) => r * g);
  const scale = useTransform(go, (g) => 0.35 + g * 0.65);
  return (
    <motion.div
      style={{ left, top, rotate, scale, opacity: go, x: "-50%", y: "-50%" }}
      className="absolute w-36 overflow-hidden rounded-xl border-4 border-white bg-white shadow-xl sm:w-64"
    >
      <Image
        src={`/projects/${projects[index].slug}.webp`}
        alt=""
        width={512}
        height={320}
        sizes="256px"
        className="aspect-[16/10] rounded-md object-cover"
      />
    </motion.div>
  );
}
