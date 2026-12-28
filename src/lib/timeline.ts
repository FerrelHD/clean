// Scene times are written in "beats". One beat is PACE screens of scrolling, so PACE is
// the single knob that makes the whole opening longer or shorter.
export const PACE = 0.74;

export const STAGE_BEATS = 3.85; // the opening, before the desktop takes over
export const END_BEAT = 5.4; // where the page ends on large screens, on the closing chat

/**
 * Beats where each scene is triggered. It then plays by itself, see use-cue.ts.
 * The hero is at beat 0. The lock screen and the chat come before any scrolling.
 */
export const cues = {
  intro: 0.32,
  ink: 0.86, // the paragraph starts filling with colour, the only part tied to the scroll
  grow: 0.88,
  gather: 1.1,
  toggle: 1.64,
  ask: 1.94,
  reply: 2.3,
  folder: 2.86,
  open: 3.14,
  desk: 3.7,
  chat: 4.9, // large screens only, small ones scroll to it
};

/** Seconds the clock card takes to swallow the paragraph, before it turns into a bubble. */
export const PULL = 0.38;

/** Beats the menu and buttons scroll to. */
export const scenes = { about: 1.74, work: 4.1, chat: 5.3 };

export const track = `${(STAGE_BEATS * PACE + 1) * 100}svh`;
export const shell = `${(END_BEAT * PACE + 1) * 100}svh`;

/** Pixels per beat. Uses the stage, not innerHeight, so mobile toolbars don't cause jumps. */
export const beatSize = () =>
  (document.getElementById("stage")?.offsetHeight ?? window.innerHeight) * PACE;

export const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** 0 before `a`, 1 after `b`, eased in between. */
export const ramp = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Seconds until the loading screen lets go, so entrances don't play behind it. */
export const bootLeft = () => {
  const at = document.querySelector(".boot")?.getAnimations()[0]?.currentTime;
  return typeof at === "number" ? Math.max(0, 0.78 - at / 1000) : 0;
};
