"use client";

import {
  animate,
  cancelFrame,
  frame,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotionConfig,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LogoId } from "@/data/logos";
import { projects } from "@/data/projects";
import { beatAt, clamp, cues, INK, mix, PULL } from "@/lib/timeline";
import { springs, useCue } from "@/lib/use-cue";
import { useNudge } from "@/lib/use-nudge";
import { useWide } from "@/lib/use-wide";
import { Spidey, wink, useOpenCard } from "./spidey";
import { DeviceStage, Shelf, useDevice } from "./devices";
import { cardPeeks, cardsFree, flightsOf, FolderArt } from "./folder";
import { FlyingFace } from "./flying-face";
import { Hero } from "./hero";
import { LogoTile } from "./icons";
import { Chat, Lock } from "./lock";
import { Morph, type Spot } from "./morph";
import { useOS } from "./os-provider";
import { Wallpaper } from "./wallpaper";

export function useBeat() {
  const { scrollY } = useScroll();
  return useTransform(scrollY, (y) => (y ? beatAt(y) : 0));
}

type Scene = { beat: MotionValue<number> };
type FolderScene = Scene & { folderBeat: MotionValue<number> };

/**
 * The desktop's wallpaper, which fades in as the folder opens. It is gone once the closing chat
 * covers it, or phones would show it below the chat when the page bounces at its end.
 *
 * On small screens it is also gone while the window covers the screen, as a fast swipe would show it
 * past the end of the list. It is back well before the window's top edge is. Coming back from the
 * chat, it waits until the last bubble has grown into the window.
 */
export function DeskWallpaper({ beat, folderBeat }: FolderScene) {
  const opacity = useCue(folderBeat, cues.open, { bounce: 0 });
  const wide = useWide();
  const covered = useCue(beat, cues.chat, {
    delay: wide ? 0.8 : 0.4,
    linger: wide ? 0 : 0.5,
    duration: 0.01,
    back: 0.01,
    even: true,
  });
  const { scrollY } = useScroll();
  const buried = useMotionValue(0);
  useEffect(() => {
    const check = () => {
      const top = wide ? 0 : (document.querySelector("[data-slot=window]")?.getBoundingClientRect().top ?? 0);
      buried.set(top < -window.innerHeight / 4 ? 1 : 0);
    };
    check();
    return scrollY.on("change", check);
  }, [wide, scrollY, buried]);
  const visibility = useTransform([opacity, covered, buried], ([o, c, b]: number[]) =>
    o > 0.01 && c < 1 && !b ? "visible" : "hidden",
  );
  return (
    <motion.div data-scene className="fixed inset-0 -z-10" style={{ opacity, visibility }}>
      <Wallpaper />
    </motion.div>
  );
}

export function Opening({ beat, folderBeat }: FolderScene) {
  const { phase, setPhase, device } = useOS();
  const stage = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  const [typing, setTyping] = useState(false);
  const [happy, setHappy] = useState(false);
  if (phase === "lock" && typing) setTyping(false);
  const { view, open, close, swap, p, q, page } = useDevice(stage, beat);
  const note = useNudge(phase === "lock");

  useEffect(() => {
    const check = (b: number) => {
      setPast(b >= cues.intro);
      // The page moved some other way, for example with the scrollbar: skip the lock screen.
      if (b > 0.02) setPhase("hero");
    };
    check(beat.get());
    return beat.on("change", check);
  }, [beat, setPhase]);

  const spot: Spot =
    phase === "lock" ? "note" : phase === "chat" && !typing ? "hey" : phase !== "hero" ? "typing" : past ? "card" : "photo";
  return (
    <div>
      <div ref={stage} id="stage" data-device={device} className="sticky top-0 h-svh overflow-clip">
        <Chat onTyping={useCallback(() => setTyping(true), [])} />
        <Intro beat={beat} />
        <Ask beat={beat} />
        <OpenFolder beat={beat} folderBeat={folderBeat} />
        <Lock beat={beat} hand={note.hand} />
        {view && <DeviceStage key={view.kind} view={view} p={p} q={q} close={close} swap={swap} />}
        {/* The page that shrinks into a device. It only needs a background while it does. */}
        <motion.div
          data-page
          style={page}
          className={`pointer-events-none absolute inset-0 z-30 origin-top-left ${view && view.kind !== "phone" ? "bg-linear-to-b from-(--bg-top) to-bg" : ""}`}
        >
          <Hero on={phase === "hero" && !past} onPhoto={setHappy} onKey={open} />
          {view?.kind === "web" && <Shelf />}
          {/* The notification is made of these two, so they react to the hand as one. */}
          <motion.div style={note.style} className="note-nudge pointer-events-none absolute inset-0 z-10">
            <Morph spot={spot} beat={beat} happy={happy} docked={device === "phone"} />
            <FlyingFace />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

const useVisibility = (opacity: MotionValue<number>) =>
  useTransform(opacity, (o) => (o > 0.01 ? "visible" : "hidden"));

/** A message that pops in `delay` seconds after the scene starts. */
function Pop({
  beat,
  from,
  delay,
  me,
  children,
}: Scene & { from: number; delay: number; me?: boolean; children: React.ReactNode }) {
  const p = useCue(beat, from, { delay, duration: 0.4, bounce: 0.32 });
  const scale = useTransform(p, (v) => 0.6 + v * 0.4);
  return (
    <motion.div style={{ opacity: p, scale, originX: me ? 1 : 0, originY: 1 }}>{children}</motion.div>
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

/** The beat at which the ink reaches what follows a placeholder such as "[tools]". */
function inkAt(words: string[], token: string) {
  const count = (list: string[]) => list.filter((w) => w[0] !== "[").join("").replace("~", "").length;
  return cues.ink + (count(words.slice(0, words.indexOf(token))) / count(words)) * INK;
}

/** One spring per tile, so they set off in turn and each can overshoot on its own. */
function useTiles(beat: MotionValue<number>, from: number) {
  const spring = { duration: 0.78, bounce: 0.18, back: 0.6 };
  const a = useCue(beat, from, { ...spring, linger: 0.24 });
  const b = useCue(beat, from, { ...spring, delay: 0.12, linger: 0.16 });
  const c = useCue(beat, from, { ...spring, delay: 0.26, linger: 0.08 });
  const d = useCue(beat, from, { ...spring, delay: 0.38 });
  return useMemo(() => [a, b, c, d], [a, b, c, d]);
}

/** Where an element rests inside `root`, whatever its transform. Its middle, in pixels. */
function middle(node: HTMLElement, root: HTMLElement) {
  let [x, y] = [node.offsetWidth / 2, node.offsetHeight / 2];
  for (let n: HTMLElement | null = node; n && n !== root; n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { x, y };
}

const MARGIN = 20; // what stays free beside the paragraph
const MENU = 84; // and above it

/** Moves the paragraph so that its card opens where the photo was, as far as it fits. */
function align(el: HTMLElement) {
  const text = el.querySelector<HTMLElement>(".intro-size")!;
  const card = el.querySelector<HTMLElement>("[data-room]")!;
  const photo = document.querySelector<HTMLElement>("[data-slot=photo]");
  if (!photo) return;
  text.style.left = text.style.top = "0px";
  text.style.paddingLeft = "";
  const to = middle(photo, el.parentElement!);
  let at = middle(card, el);
  const fit = (by: number, low: number, high: number) => Math.min(Math.max(by, low), Math.max(low, high));
  const x = to.x - photo.offsetWidth / 2 - (at.x - card.offsetWidth / 2);
  const left = fit(x, MARGIN - text.offsetLeft, el.offsetWidth - MARGIN - text.offsetLeft - text.offsetWidth);
  text.style.left = `${left}px`;
  // On a phone it is as wide as the screen. The rest of the way comes off its width.
  if (x > left) text.style.paddingLeft = `${x - left}px`;
  at = middle(card, el);
  const { offsetTop, offsetHeight } = text;
  text.style.top = `${fit(to.y - at.y, MENU - offsetTop, el.offsetHeight - MARGIN - offsetTop - offsetHeight)}px`;
}

/** The resting layout of the paragraph, and each piece's way to the card. */
function measureIntro(el: HTMLElement) {
  const words = [...el.querySelectorAll<HTMLElement>("[data-word]")].map((node) => ({ node }));
  const letters = [...el.querySelectorAll<HTMLElement>("[data-letter]")].map((node) => ({ node }));
  const extras = [...el.querySelectorAll<HTMLElement>("[data-pulled]")].map((node) => ({ node }));
  const spot = el.querySelector<HTMLElement>("[data-box]")!;
  const card = middle(el.querySelector<HTMLElement>("[data-room]")!, el);
  const stage = { width: el.offsetWidth, height: el.offsetHeight };
  const far = Math.hypot(stage.width, stage.height) * 0.6;
  // What follows the card on its line stays close to it while it is small.
  [...words, ...extras].forEach(({ node }) => {
    const at = middle(node, el);
    node.toggleAttribute("data-beside", at.x > card.x && Math.abs(at.y - card.y) < node.offsetHeight / 2);
  });
  const mid = middle(spot, el);
  // How far each piece is from the switch, from 0 to 1 for the farthest.
  const from = middle(el.querySelector<HTMLElement>("[data-switch]")!, el);
  const away = (at: { x: number; y: number }) => Math.hypot(at.x - from.x, at.y - from.y);
  const reach = [...letters, ...extras].map(({ node }) => away(middle(node, el)));
  const most = Math.max(...reach, away(card), 1);
  const [width, height] = [spot.offsetWidth, spot.offsetHeight];
  return {
    letters,
    extras,
    em: parseFloat(getComputedStyle(el.querySelector(".intro-size")!).fontSize),
    card,
    stage,
    box: { width, height, left: mid.x - width / 2, top: mid.y - height / 2 },
    waves: { pieces: reach.map((d) => d / most), box: away(mid) / most, card: away(card) / most },
    falls: [...letters, ...extras].map(({ node }) => {
      const at = middle(node, el);
      const [dx, dy] = [card.x - at.x, card.y - at.y];
      return { dx, dy, near: Math.min(1, Math.hypot(dx, dy) / far) };
    }),
  };
}

const SPREAD = 0.7; // how much later the far letters set off than the near ones
const CREST = 0.45; // how wide the wave from the switch is, as a share of its way

function Intro({ beat }: Scene) {
  const { t } = useOS();
  const wide = useWide();
  const words = useMemo(() => {
    const all = t.intro.split(" ");
    return wide ? all : [t.introStart, ...all.slice(all.indexOf("[time]"))];
  }, [t, wide]);
  const root = useRef<HTMLElement>(null);
  const opacity = useCue(beat, cues.intro, { delay: 0.2, bounce: 0 });
  const pop = useCue(beat, cues.intro, { delay: 0.95 });
  const grow = useCue(beat, cues.grow);
  // The question about the work pulls the whole paragraph into the card.
  const pull = useCue(beat, cues.ask, { even: true, duration: PULL, back: 0.6, linger: 0.24 });
  // The switch at the end brings the paragraph to life: a wave runs from it through the letters and
  // the tools, and the card blinks as it gets there. It waits for the knob to slide over.
  // Coming straight from the menu, the switch first waits for the words, see `--in` in globals.css.
  const wordsIn = useCue(beat, cues.intro, { even: true, delay: 0.9 + words.length * 0.055, duration: 0.01, back: 0.01 });
  const switchBeat = useTransform([beat, wordsIn], ([b, ready]: number[]) => (ready === 1 ? b : Math.min(b, cues.toggle - 0.01)));
  const wave = useCue(switchBeat, cues.toggle, { even: true, duration: 0.85, delay: 0.2, back: 0.3 });
  const visibility = useTransform([opacity, pull], ([o, p]: number[]) => (o > 0.01 && p < 1 ? "visible" : "hidden"));
  const tiles = useTiles(beat, inkAt(words, "[tools]"));
  const unfolded = useOpenCard(beat);

  // About a hundred letters move at once, so this writes styles directly instead of
  // giving every letter its own motion value. Only the ink follows the scroll. The words come
  // in with `data-in`, see globals.css, so that costs nothing here.
  // Where everything rests. It only changes with the layout, so it is measured once per layout.
  const rest = useRef<ReturnType<typeof measureIntro> | null>(null);
  const bursting = useRef(false);
  const waving = useRef(true);
  const winked = useRef(false);
  // What was written last, so that letters which stay as they are cost nothing.
  const written = useRef(new WeakMap<HTMLElement, string>());
  const paint = useCallback(() => {
    const el = root.current;
    const b = beat.get();
    if (!el) return;
    const inside = String(b >= cues.intro);
    if (el.dataset.in !== inside) el.dataset.in = inside;
    if (b > cues.folder + 0.3) return;
    const write = (node: HTMLElement, style: Record<string, string>) => {
      const all = Object.values(style).join();
      if (written.current.get(node) === all) return;
      written.current.set(node, all);
      for (const name in style) node.style.setProperty(name, style[name]);
    };
    write(el, { "--grow": String(grow.get()) });
    rest.current ??= measureIntro(el);
    const { letters, extras, falls, waves, card, box, stage, em } = rest.current;
    const pulled = pull.get();
    // Which way it plays only changes at either end, so turning around halfway never jumps.
    if (pulled === 0) bursting.current = false;
    if (pulled === 1) bursting.current = true;
    // Once it is through, scrolling back up only resets it, or it would run backwards.
    const waved = wave.get();
    if (waved === 0) [waving.current, winked.current] = [true, false];
    if (waved === 1) waving.current = false;
    const front = waved * (1 + CREST);
    /** How high the wave lifts something right now, in pixels. */
    const lift = (away: number) =>
      waving.current ? Math.sin(clamp((front - away) / CREST) * Math.PI) * 0.15 * em * (1 - pulled) : 0;
    if (waving.current && !winked.current && !pulled && front > waves.card + CREST / 2) {
      winked.current = true;
      wink();
    }
    /** How far something has fallen into the card. The nearest go first, in and out. */
    const fallen = (near: number) => {
      const t = bursting.current ? 1 - pulled : pulled;
      const go = clamp(t * (1 + SPREAD) - near * SPREAD);
      return bursting.current ? (1 - go) ** 2.4 : go ** 1.8;
    };
    const fall = (i: number) => {
      const at = falls[i];
      if (!pulled) return { move: "", spin: 0, size: 1, seen: 1 };
      const g = fallen(at.near);
      return {
        move: `translate(${at.dx * g}px, ${at.dy * g}px) `,
        spin: clamp(g * 1.6) * Math.max(-38, Math.min(38, at.dx * 0.13)),
        size: 1 - 0.55 * g,
        seen: clamp((1 - g) / 0.4),
      };
    };
    letters.forEach(({ node }, i) => {
      const at = i / letters.length;
      const ink = clamp((b - cues.ink - at * INK) / 0.09);
      const n = Number(node.dataset.wobble ?? 0);
      const wobble = n ? 1 - ink : 0;
      // Letters hop as the ink reaches them, so it runs through the line as a small wave.
      const hop = n ? 0 : Math.sin(ink * Math.PI);
      const y = Math.sin(n * 1.7) * 9 * wobble - hop * 0.13 * em - lift(waves.pieces[i]);
      const { move, spin, size, seen } = fall(i);
      write(node, {
        opacity: String(seen),
        color: ink === 1 ? "" : `color-mix(in srgb, var(--ink) ${(ink * 100).toFixed()}%, var(--ghost))`,
        transform: `${move}translateY(${y}px) rotate(${Math.cos(n * 2.1) * 24 * wobble + spin - hop * 5}deg) scale(${size * (1 + hop * 0.05)})`,
      });
    });
    extras.forEach(({ node }, i) => {
      const { move, spin, size, seen } = fall(letters.length + i);
      write(node, { transform: `${move}translateY(${-lift(waves.pieces[letters.length + i])}px) rotate(${spin}deg) scale(${size})`, "--seen": String(seen) });
    });
    const toggled = String(switchBeat.get() >= cues.toggle);
    if (el.dataset.on !== toggled) el.dataset.on = toggled;

    el.querySelectorAll<HTMLElement>("[data-tile]").forEach((node, i) => {
      const tool = tools[i];
      const [x, y] = stage.width < 1024 ? tool.narrow : tool.wide;
      const go = tiles[i].get();
      const toX = box.left + box.width * (i % 2 ? 0.71 : 0.29);
      const toY = box.top + box.height * (i > 1 ? 0.71 : 0.29);
      // The box is on its way to the card itself, and takes the tiles along at their own pace.
      const g = pulled ? fallen(0.3 + i * 0.14) : 0;
      const [fromX, fromY] = [(x / 100) * stage.width, (y / 100) * stage.height];
      // It bows out to one side on the way, so the four seem to swirl into the box.
      const bow = Math.sin(clamp(go) * Math.PI) * 0.16;
      const cx = mix(mix(fromX, toX, go) - (toY - fromY) * bow, card.x, g);
      const cy = mix(mix(fromY, toY, go) + (toX - fromX) * bow, card.y, g) - lift(waves.box);
      const scale = pop.get() * mix(1, (box.width * 0.38) / TILE, go) * (1 - 0.6 * g);
      const transform = `translate(${cx - TILE / 2}px, ${cy - TILE / 2}px) rotate(${tool.tilt * (1 - go) + g * 60 * (i % 2 ? 1 : -1)}deg) scale(${scale})`;
      const loose = clamp(1 - go);
      write(node, {
        opacity: String(clamp((1 - g) / 0.4)),
        transform,
        "--loose": loose.toFixed(2),
        "--float": loose > 0.01 ? "running" : "paused",
      });
    });
  }, [beat, pop, grow, tiles, pull, wave, switchBeat]);
  useEffect(() => {
    // Several springs can move in the same frame; this paints once for all of them.
    const repaint = () => frame.render(paint);
    const reflow = () => {
      if (root.current) align(root.current);
      rest.current = null;
      repaint();
    };
    // Both headline and paragraph change size with the screen, the font and the language.
    const watch = new ResizeObserver(reflow);
    root.current?.parentElement?.querySelectorAll("[data-slot=photo], [data-room]").forEach((el) => watch.observe(el));
    if (root.current) watch.observe(root.current);
    const stops = [beat, pop, grow, pull, wave, switchBeat, ...tiles].map((v) => v.on("change", repaint));
    return () => {
      stops.forEach((stop) => stop());
      cancelFrame(paint);
      watch.disconnect();
    };
  }, [beat, pop, grow, pull, wave, switchBeat, tiles, paint, words]);

  const at = (w: number) => ({ "--i": w }) as React.CSSProperties;
  return (
    <motion.section
      data-scene
      ref={root}
      style={{ opacity, visibility }}
      className="group/intro absolute inset-0 grid place-items-center px-5 sm:px-10"
    >
      <p className="sr-only">{t.introPlain}</p>
      <p
        aria-hidden
        className="intro-size relative max-w-[15em] leading-[1.36] font-semibold tracking-[-.035em]"
      >
        {words.map((word, w) => {
          if (word === "[time]")
            return (
              // Room for the open card from the start, so the lines never break anew. The card can be
              // a little higher than a line, and must not push the lines apart.
              <span
                key={w}
                data-room
                className="relative -top-[.06em] z-1 mr-[.24em] inline-block h-[1.2em] w-[calc(var(--face)*2.8)] align-middle"
              >
                <span
                  data-slot="card"
                  data-cursor={unfolded ? t.cursor.press : undefined}
                  onClick={unfolded ? wink : undefined}
                  className="spidey-size absolute top-1/2 left-0 block h-(--face) w-[calc(var(--face)*(1+var(--grow,0)*1.8))] -translate-y-1/2 opacity-[calc(var(--card,0)*var(--show-card,1))]"
                >
                  <Spidey open={unfolded} className="size-full rounded-[.28em]" />
                </span>
              </span>
            );
          if (word === "[tools]")
            return (
              <span
                key={w}
                data-box
                data-pulled
                style={at(w)}
                className="mr-[.24em] inline-block size-[1.16em] rounded-[24%] relative -top-[.06em] bg-ink/12 align-middle opacity-(--seen,0)"
              />
            );
          if (word === "[toggle]")
            return (
              <span
                key={w}
                data-switch
                data-pulled
                style={at(w)}
                className="mr-[.24em] inline-block h-[.96em] w-[1.6em] rounded-full bg-ink/15 relative -top-[.06em] p-[.07em] align-middle opacity-(--seen,0) transition-colors duration-300 group-data-[on=true]/intro:bg-[#30d158]"
              >
                <span className="block aspect-square h-full rounded-full bg-white shadow-md transition-transform duration-300 group-data-[on=true]/intro:translate-x-[.64em]" />
              </span>
            );
          const wobbly = word.startsWith("~");
          return (
            <span key={w} data-word style={at(w)} className="mr-[.24em] inline-block whitespace-nowrap">
              {[...word.replace("~", "")].map((char, c) => (
                <span
                  key={c}
                  data-letter
                  data-wobble={wobbly ? c + 1 : undefined}
                  className="inline-block"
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
            <span className="tool-float block">
              <LogoTile id={id} className="size-15 shadow-[0_10px_22px_-6px_rgb(0_0_0/.45)]" />
            </span>
          </span>
        ))}
      </div>
    </motion.section>
  );
}

function Ask({ beat }: Scene) {
  const { t } = useOS();
  const opacity = useCue(beat, cues.ask, { delay: 0.2, bounce: 0 });
  // The question shoots up and out as the answer turns into the folder, and drops back in.
  const leave = useCue(beat, cues.folder, { duration: 0.5, bounce: 0, back: 0.55 });
  const fade = useCue(beat, cues.folder, { even: true, duration: 0.24, delay: 0.04, back: 0.2, linger: 0.08 });
  const y = useTransform(leave, (l) => `${l * -42}svh`);
  const seen = useTransform(fade, (f) => 1 - f);
  const visibility = useTransform([opacity, fade], ([o, f]: number[]) => (o > 0.01 && f < 1 ? "visible" : "hidden"));
  return (
    <motion.section
      data-scene
      style={{ opacity, visibility }}
      className="absolute inset-0 mx-auto flex max-w-3xl flex-col justify-center gap-4 px-5 text-xl sm:text-2xl"
    >
      <motion.div style={{ y, opacity: seen }}>
        <Pop beat={beat} from={cues.ask} delay={PULL + 0.1} me>
          <p className="bubble" data-me data-tail>
            {t.ask}
          </p>
        </Pop>
      </motion.div>
      {/* The dots, then the answer in the same place. window-morph.tsx brings the card here
          as the dots, stretches them into the answer, and that into the folder. */}
      <div className="grid items-end justify-items-start *:col-start-1 *:row-start-1">
        <span
          className="bubble typing flex! h-[2.55em] items-center gap-1.5 py-0! opacity-(--show-typing,0)"
          data-slot="typing-dots"
          data-tail
          aria-hidden
        >
          <i />
          <i />
          <i />
        </span>
        <p className="bubble opacity-(--show-reply,0)" data-slot="reply" data-tail>
          {t.reply}
        </p>
      </div>
    </motion.section>
  );
}

function OpenFolder({ beat, folderBeat }: FolderScene) {
  const { t, goTo } = useOS();
  const wide = useWide();
  const calm = useReducedMotionConfig();
  // Fully there by the time the travelling folder hands over to this one.
  const shown = useCue(beat, cues.folder, { to: cues.desk, delay: 0.1, duration: 0.3, bounce: 0 });
  const label = useCue(beat, cues.folder, { delay: 0.4 });
  const open = useCue(folderBeat, cues.open, { delay: 0.1 });
  const visibility = useVisibility(shown);
  // For the cards, the folder stays closed until they are free to come out.
  const cardBeat = useTransform([folderBeat, cardsFree], ([b, free]: number[]) => (free ? b : Math.min(b, cues.folder)));
  const lid = useMotionValue(0);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [scene, setScene] = useState(() => {
    const b = beat.get();
    return { active: b >= cues.folder && b < cues.desk, isOpen: folderBeat.get() >= cues.open };
  });

  useEffect(() => {
    const sync = () => {
      const b = beat.get();
      const active = b >= cues.folder && b < cues.desk;
      const isOpen = folderBeat.get() >= cues.open;
      setScene((prev) => (prev.active === active && prev.isOpen === isOpen ? prev : { active, isOpen }));
      if (!active || isOpen) {
        setHovered(false);
        setPressed(false);
      }
    };
    sync();
    const stops = [beat.on("change", sync), folderBeat.on("change", sync)];
    return () => stops.forEach((stop) => stop());
  }, [beat, folderBeat]);

  const peeking = hovered && scene.active && !scene.isOpen;

  useEffect(() => {
    const target = scene.isOpen ? -38 : peeking ? -26 : 0;
    if (calm) {
      lid.jump(target);
      return;
    }
    const spring = scene.isOpen
      ? { ...springs.bounce, delay: lid.get() < -1 ? 0 : 0.1 }
      : peeking
      ? springs.bounce
      : springs.move;
    const run = animate(lid, target, spring);
    return () => run.stop();
  }, [scene.isOpen, peeking, calm, lid]);

  const color = useTransform(open, (o) => (o > 0.5 ? "#ffffff" : "var(--ink)"));
  const backgroundColor = useTransform(open, [0, 1], ["rgb(0 0 0 / 0)", "rgb(0 0 0 / 0.6)"]);

  return (
    <motion.section
      data-scene
      style={{ opacity: shown, visibility }}
      className="absolute inset-0 grid place-items-center [container-type:size]"
    >
      <motion.button
        type="button"
        data-cursor={t.cursor.open}
        onClick={() => goTo("work")}
        onPointerEnter={(e) => e.pointerType !== "touch" && scene.active && !scene.isOpen && setHovered(true)}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") setHovered(false);
          setPressed(false);
        }}
        onPointerDown={() => {
          if (scene.active && !scene.isOpen) setHovered(true);
          setPressed(true);
        }}
        onPointerUp={() => setPressed(false)}
        onPointerCancel={() => {
          setHovered(false);
          setPressed(false);
        }}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && scene.active && !scene.isOpen && setHovered(true)}
        onBlur={() => {
          setHovered(false);
          setPressed(false);
        }}
        animate={{ scale: pressed ? 0.97 : 1 }}
        transition={springs.press}
        className="relative mt-[16svh] w-60 will-change-transform sm:w-88"
      >
        <span data-slot="folder" className="relative block h-51 opacity-(--show-folder,1) sm:h-67">
          <FolderArt lid={lid}>
            <span aria-hidden className="pointer-events-none absolute inset-0 z-1 block">
              {cardPeeks.map((peek, i) => (
                <PeekCard key={projects[i].slug} index={i} peeking={peeking} isOpen={scene.isOpen} {...peek} />
              ))}
              {flightsOf(wide).flights.map((f, i) => (
                <FlyingCard key={projects[i].slug} beat={cardBeat} index={i} wide={wide} {...f} />
              ))}
            </span>
          </FolderArt>
        </span>
        <motion.span
          style={{ color, backgroundColor, opacity: label }}
          className="mx-auto mt-3 block w-fit rounded-full px-3 py-0.5 font-semibold"
        >
          {t.folder}
        </motion.span>
      </motion.button>
    </motion.section>
  );
}

function PeekCard({
  index,
  peeking,
  isOpen,
  x,
  y,
  r,
  scale,
}: {
  index: number;
  peeking: boolean;
  isOpen: boolean;
  x: string;
  y: string;
  r: number;
  scale: number;
}) {
  const target = peeking
    ? { x, y, rotate: r, scale, opacity: 1 }
    : isOpen
    ? { opacity: 0 }
    : { x: "0%", y: "10%", rotate: 0, scale: 0.72, opacity: 0 };

  const transition = peeking
    ? {
        ...springs.bounce,
        delay: index * 0.04,
        opacity: { duration: 0.12, delay: index * 0.04 },
      }
    : isOpen
    ? { duration: 0.14, ease: "easeOut" as const }
    : {
        ...springs.move,
        opacity: { duration: 0.14, delay: 0.06 },
      };

  return (
    <motion.span
      initial={{ x: "0%", y: "10%", rotate: 0, scale: 0.72, opacity: 0 }}
      animate={target}
      transition={transition}
      className="absolute top-[22%] left-1/2 -ml-[23%] block w-[46%] overflow-hidden rounded-xl border-[3px] border-white bg-white shadow-lg will-change-transform"
    >
      <Image
        src={`/projects/${projects[index].slug}.webp`}
        alt=""
        width={384}
        height={240}
        sizes="(min-width: 640px) 170px, 115px"
        className="aspect-[16/10] w-full rounded-[7px] object-cover"
      />
    </motion.span>
  );
}

function FlyingCard({
  beat,
  index,
  wide,
  x,
  y,
  r,
  s,
}: Scene & { index: number; wide: boolean; x: number; y: number; r: number; s: number }) {
  // From here flying-tiles.tsx takes over and carries them into the window. On small screens they
  // come out anew on the way back, as the window doesn't bring them along.
  const go = useCue(beat, cues.open, {
    to: wide ? undefined : cues.desk,
    delay: 0.05 + index * 0.025,
    duration: 0.48,
    bounce: 0.32,
    linger: index * 0.025,
  });
  // Small, it lies wholly behind the folder's front, so it can be there at once and slide out solid.
  const out = useTransform(go, (g): number => (g > 0.01 ? 1 : 0));
  const opacity = useMotionTemplate`calc(${out} * var(--show-cards, 1))`;
  const { rise } = flightsOf(wide);
  const tx = useTransform(go, (g) => `${(-50 + x * 100 * g).toFixed(2)}%`);
  // Lift out of the folder's top opening first, especially for cards landing lower on the sides.
  const ty = useTransform(go, (g) => {
    const arc = Math.sin(clamp(g) * Math.PI) * (y > -1 ? -14 : -4);
    return `calc(-50% + ${g.toFixed(4)} * max(${y * 100}%, ${-rise * 100}cqh) + ${arc.toFixed(3)}cqh)`;
  });
  const rotate = useTransform(go, (g) => r * g);
  const scale = useTransform(go, (g) => 0.35 + g * (s - 0.35));
  // On small screens it looks just like the LightTile that takes over from it, which can't change
  // its shape on the way: twice as wide as high, with the border over the picture.
  return (
    <motion.span
      data-card={projects[index].slug}
      style={{ x: tx, y: ty, rotate, scale, opacity }}
      className="pointer-events-none absolute top-[58%] left-1/2 block w-36 overflow-hidden rounded-xl bg-white will-change-transform max-lg:shadow-[0_10px_20px_-6px_rgb(0_0_0/.2)] max-lg:after:absolute max-lg:after:inset-0 max-lg:after:rounded-[inherit] max-lg:after:shadow-[inset_0_0_0_4px_#fff] sm:w-64 lg:border-4 lg:border-white lg:shadow-xl"
    >
      <Image
        src={`/projects/${projects[index].slug}.webp`}
        alt=""
        width={512}
        height={320}
        sizes="256px"
        className="aspect-[2/1] w-full object-cover lg:aspect-[16/10] lg:rounded-md"
      />
    </motion.span>
  );
}
