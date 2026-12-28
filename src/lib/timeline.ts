// Scene times are written in "beats". One beat is PACE screens of scrolling, so PACE is
// the single knob that makes the whole opening longer or shorter.
export const PACE = 0.74;

export const STAGE_BEATS = 4; // the opening, before the desktop takes over
export const HOLD_BEATS = 0.9; // how long the desktop stays pinned on large screens

export const scenes = { message: 0.98, about: 2.5, work: 4.25 };

export const track = `${(STAGE_BEATS * PACE + 1) * 100}svh`;
export const shell = `${((STAGE_BEATS + HOLD_BEATS) * PACE + 1) * 100}svh`;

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
