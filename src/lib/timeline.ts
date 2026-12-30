import { isWide } from "./is-wide";

// Scene times are written in "beats". One beat is PACE screens of scrolling, so PACE is
// the single knob that makes the whole opening longer or shorter. On small screens a swipe covers
// more than a turn of the wheel, so there the scenes lie further apart.
const PACE = { wide: 0.74, small: 1.05 };

export const STAGE_BEATS = 4.3; // the opening, before the desktop takes over
export const END_BEAT = 5.85; // where the page ends, on the closing chat

/**
 * Beats where each scene is triggered. It then plays by itself, see use-cue.ts.
 * The hero is at beat 0. The lock screen and the chat come before any scrolling.
 */
export const cues = {
  intro: 0.32,
  ink: 0.86, // the paragraph starts filling with colour, the only part tied to the scroll
  grow: 0.96, // the card opens
  toggle: 2.1, // once the last letter has its ink, and sends a wave back through the paragraph
  ask: 2.39,
  reply: 2.75,
  folder: 3.31,
  open: 3.59,
  desk: 4.15,
  chat: 5.35,
};

/** Beats the ink takes from the first letter of the paragraph to the last. */
export const INK = 1.15;

/** Seconds the card takes to swallow the paragraph, before it turns into a bubble. */
export const PULL = 0.38;

/** Beats the menu and buttons scroll to. */
export const scenes = { about: 2.2, work: 4.55, chat: 5.75 };

/** For the style of the page. `--pace` is set in globals.css, as the server can't know the screen. */
export const paces = { "--pace-wide": PACE.wide, "--pace-small": PACE.small };
export const deskTop = `calc(${scenes.work} * var(--pace) * 100svh)`;
export const shell = `calc((${END_BEAT} * var(--pace) + 1) * 100svh)`;

/** Pixels per beat. Uses the stage, not innerHeight, so mobile toolbars don't cause jumps. */
export const beatSize = () =>
  (document.getElementById("stage")?.offsetHeight ?? window.innerHeight) * (isWide() ? PACE.wide : PACE.small);

/**
 * On small screens the desktop is taller than the screen and scrolls. The beats wait meanwhile,
 * for this many pixels, so everything after it comes at its usual beat.
 */
let pause = 0;

/**
 * Measures the desktop and tells the page how long it is, see `.desk-way` in globals.css.
 * The layout also runs this as text while the page is still being read, or a reload would find the
 * page too short to go back to where it was. So it can't use anything from outside.
 */
const measureDesk = (free: number) => {
  const tall = document.getElementById("desk")!.offsetHeight;
  const pause = Math.max(0, tall - free * document.getElementById("stage")!.offsetHeight);
  const { style } = document.documentElement;
  style.setProperty("--tall", `${tall}px`);
  style.setProperty("--pause", `${pause}px`);
  return pause;
};
/** Screens to scroll at the end of the list before the chat comes. */
const REST = 0.08;
// Screens of the desktop that need no pause: the one in view, and the last part of the list. That
// already counts towards the chat, or the end of it would drag on.
const FREE = 1 + (cues.chat - scenes.work) * PACE.small - REST;
export const fitDesk = () => {
  pause = measureDesk(FREE);
};
export const fitDeskEarly = `(${measureDesk})(${FREE})`;

export const beatAt = (y: number) => {
  const rest = scenes.work * beatSize();
  return Math.max(Math.min(y, rest), y - pause) / beatSize();
};
export const scrollAt = (beat: number) => beat * beatSize() + (beat > scenes.work ? pause : 0);

export const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** 0 before `a`, 1 after `b`, eased in between. */
export const ramp = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// The loading screen, see boot.tsx. In seconds, and the same as in globals.css.
const MOOD = 0.28; // each mood, while the page isn't ready
const LEAD = 0.16; // the mood it is at once it is ready
const FIRST = 0.65; // the same on a first visit, when the graphics card holds everything up for a while
const QUICK = 0.12; // each mood that is still to come
const SMILE = 0.2; // the happy one before the last
const BOOT = 0.62; // from the last mood until the portrait takes off

const BACK = 0.15; // for a reload further down, which only needs the page to be in place

/** The layout's script marks a reload that goes back to a place further down. */
const wentBack = () => document.documentElement.classList.contains("unlocked");

/** The moods that are still to come when the page is ready, and when each one starts. */
export const bootEnding = (boot: HTMLElement) => {
  if (wentBack()) return [{ face: 5, from: BACK }]; // out of sight, see globals.css
  const at = Number(boot.querySelector(".boot-faces")?.getAnimations()[0]?.currentTime ?? 0) / 1000;
  const seen = Math.floor(at / MOOD);
  const moods = [seen % 4];
  for (let face = seen + 1; face < 4; face++) moods.push(face);
  // Not from the cache, so it is the first visit.
  const fresh = performance.getEntriesByType("resource").some((r) => r.name.endsWith("/faces.webp") && (r as PerformanceResourceTiming).transferSize > 0);
  const lead = fresh ? FIRST : LEAD;
  const smile = lead + (moods.length - 1) * QUICK;
  return [
    ...moods.map((face, i) => ({ face, from: i && lead + (i - 1) * QUICK })),
    { face: 4, from: smile },
    { face: 5, from: smile + SMILE },
  ];
};

/** Seconds from when the page is ready until the last mood. Kept with the loading screen, as all have to agree. */
export const bootWait = (boot: HTMLElement) => {
  if (!boot.style.getPropertyValue("--wait") && document.documentElement.classList.contains("hold"))
    boot.style.setProperty("--wait", `${bootEnding(boot).at(-1)!.from.toFixed(3)}s`);
  return parseFloat(boot.style.getPropertyValue("--wait")) || 0;
};

/** Seconds until the loading screen lets go, so entrances don't play behind it. */
export const bootLeft = () => {
  const boot = document.querySelector<HTMLElement>(".boot");
  const at = boot?.getAnimations()[0]?.currentTime;
  if (!boot || typeof at !== "number") return 0;
  // An animation only knows the time of the last frame, which is long ago while the page gets going.
  const late = performance.now() - Number(document.timeline.currentTime ?? performance.now());
  return Math.max(0, bootWait(boot) + BOOT - (at + late) / 1000);
};

let settled = false;
/** Whether a reload is still going back to its place, behind the plain loading screen. Everything
    is put where it belongs then, instead of playing how it got there. */
export const returning = () => {
  if (settled || !wentBack()) return false;
  settled = !document.documentElement.classList.contains("hold") && !bootLeft();
  return !settled;
};

/** Does heavy work `seconds` after the loading screen let go, or at once if that was long ago. */
export const afterBoot = (seconds: number, work: () => void) => {
  const left = bootLeft();
  if (!left) {
    work();
    return () => {};
  }
  const id = setTimeout(work, (left + seconds) * 1000);
  return () => clearTimeout(id);
};
