import { animate, useMotionValue, useReducedMotionConfig, type MotionValue } from "motion/react";
import { useEffect } from "react";
import { returning } from "./timeline";

/** Shared spring physics tuned by role: snappy press, bouncy reveal, controlled settle. */
export const springs = {
  press: { type: "spring", visualDuration: 0.18, bounce: 0.15 },
  pop: { type: "spring", visualDuration: 0.4, bounce: 0.32 },
  move: { type: "spring", visualDuration: 0.5, bounce: 0.2 },
  morph: { type: "spring", visualDuration: 0.56, bounce: 0.2 },
  bounce: { type: "spring", visualDuration: 0.5, bounce: 0.42 },
} as const;

type Options = {
  /** Beat at which it leaves again. By default it stays until you scroll back. */
  to?: number;
  /** Seconds to wait before entering. Scenes passed faster than this never show. */
  delay?: number;
  duration?: number;
  bounce?: number;
  /** Seconds to wait before leaving. */
  linger?: number;
  /** Seconds the way back takes. */
  back?: number;
  /** Passing `to`, it stays as it is, and is only gone after these seconds, once something covers it. */
  covered?: number;
  /** Moves at one pace instead of springing, for scenes that do their own easing. */
  even?: boolean;
};

/**
 * Springs from 0 to 1 when the scroll passes the beat `from`, and back when it leaves.
 * Scrolling only decides when it starts; from there it plays on its own clock.
 */
export function useCue(
  beat: MotionValue<number>,
  from: number,
  { to = Infinity, delay = 0, duration = 0.52, bounce = 0.24, linger = 0, back = 0.42, covered, even }: Options = {},
) {
  const value = useMotionValue(from <= 0 ? 1 : 0);
  const calm = useReducedMotionConfig();
  useEffect(() => {
    let on = value.get() > 0.5;
    const check = (b: number) => {
      const next = b >= from && b < to;
      if (next === on) return;
      on = next;
      if (calm || returning()) value.jump(on ? 1 : 0);
      else if (!on && b >= to && covered !== undefined) animate(value, 0, { duration: 0, delay: covered });
      else
        animate(
          value,
          on ? 1 : 0,
          even
            ? { ease: "linear", duration: on ? duration : back, delay: on ? delay : linger }
            : on
            ? { type: "spring", visualDuration: duration, bounce, delay, restDelta: 0.001, restSpeed: 0.01 }
            : { type: "spring", visualDuration: back, bounce: 0, delay: linger, restDelta: 0.001, restSpeed: 0.01 },
        );
    };
    check(beat.get());
    return beat.on("change", check);
  }, [beat, value, calm, from, to, delay, duration, bounce, linger, back, covered, even]);
  return value;
}
