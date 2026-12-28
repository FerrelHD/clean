import { animate, useMotionValue, useReducedMotionConfig, type MotionValue } from "motion/react";
import { useEffect } from "react";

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
  { to = Infinity, delay = 0, duration = 0.65, bounce = 0.2, linger = 0, back = 0.4, even }: Options = {},
) {
  const value = useMotionValue(from <= 0 ? 1 : 0);
  const calm = useReducedMotionConfig();
  useEffect(() => {
    let on = value.get() > 0.5;
    const check = (b: number) => {
      const next = b >= from && b < to;
      if (next === on) return;
      on = next;
      if (calm) value.jump(on ? 1 : 0);
      else
        animate(
          value,
          on ? 1 : 0,
          even
            ? { ease: "linear", duration: on ? duration : back, delay: on ? delay : linger }
            : on
            ? { type: "spring", duration, bounce, delay }
            : { type: "spring", duration: back, bounce: 0, delay: linger },
        );
    };
    check(beat.get());
    return beat.on("change", check);
  }, [beat, value, calm, from, to, delay, duration, bounce, linger, back, even]);
  return value;
}
