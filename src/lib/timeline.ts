// Scene times are written in "beats". One beat is PACE screens of scrolling, so PACE is
// the single knob that makes the whole opening longer or shorter.
export const PACE = 0.74;

export const STAGE_BEATS = 4.3; // the opening, before the desktop takes over
export const END_BEAT = 5.85; // where the page ends, on the closing chat

/**
 * Beats where each scene is triggered. It then plays by itself, see use-cue.ts.
 * The hero is at beat 0. The lock screen and the chat come before any scrolling.
 */
export const cues = {
  intro: 0.32,
  ink: 0.86, // the paragraph starts filling with colour, the only part tied to the scroll
  grow: 0.96, // the clock card unfolds
  toggle: 1.94,
  ask: 2.39,
  reply: 2.75,
  folder: 3.31,
  open: 3.59,
  desk: 4.15,
  chat: 5.35,
};

/** Beats the ink takes from the first letter of the paragraph to the last. */
export const INK = 1.15;

/** Seconds the clock card takes to swallow the paragraph, before it turns into a bubble. */
export const PULL = 0.38;

/** Beats the menu and buttons scroll to. */
export const scenes = { about: 2.2, work: 4.55, chat: 5.75 };

export const deskTop = `${scenes.work * PACE * 100}svh`;
export const shell = `${(END_BEAT * PACE + 1) * 100}svh`;

/** Pixels per beat. Uses the stage, not innerHeight, so mobile toolbars don't cause jumps. */
export const beatSize = () =>
  (document.getElementById("stage")?.offsetHeight ?? window.innerHeight) * PACE;

/**
 * On small screens the desktop is taller than the screen and scrolls. The beats wait meanwhile,
 * for this many pixels, so everything after it comes at its usual beat.
 */
let pause = 0;
/** Takes how far the desktop scrolls, and returns the length of the pause. */
export const setDeskScroll = (pixels: number) =>
  // The last part of the list already counts towards the chat, or the end of it would drag on.
  (pause = Math.max(0, pixels - 0.55 * beatSize()));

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

const BOOT = 0.5; // seconds the loading picture stays, the same as `boot-stay` in globals.css

/** Seconds until the loading screen lets go, so entrances don't play behind it. */
export const bootLeft = () => {
  const at = document.querySelector(".boot")?.getAnimations()[0]?.currentTime;
  return typeof at === "number" ? Math.max(0, BOOT - at / 1000) : 0;
};
