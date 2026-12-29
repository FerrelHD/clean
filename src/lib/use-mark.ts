import { animate, useMotionValue, type MotionValue, type Transition } from "motion/react";
import { useMemo } from "react";

/**
 * The mark next to the verb in the headline, see verb.tsx. `side` and `edge` are how thick its
 * border is, `fill` how solid it is, `grip` shows the lines on its handles and `axes` its arrows.
 */
export type Shape = Record<
  "x" | "y" | "w" | "h" | "side" | "edge" | "round" | "fill" | "grip" | "axes" | "seen",
  number
>;
export type Mark = ReturnType<typeof useMark>;

/** One shape that can turn into any other, part by part. It starts out of sight. */
export function useMark() {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const w = useMotionValue(0);
  const h = useMotionValue(0);
  const side = useMotionValue(0);
  const edge = useMotionValue(0);
  const round = useMotionValue(0);
  const fill = useMotionValue(0);
  const grip = useMotionValue(0);
  const axes = useMotionValue(0);
  const seen = useMotionValue(0);
  return useMemo(() => {
    const parts: Record<keyof Shape, MotionValue<number>> = { x, y, w, h, side, edge, round, fill, grip, axes, seen };
    const each = <T,>(shape: Partial<Shape>, use: (part: MotionValue<number>, to: number) => T) =>
      (Object.keys(shape) as (keyof Shape)[]).flatMap((k) => {
        const to = shape[k];
        return to === undefined ? [] : [use(parts[k], to)];
      });
    return {
      ...parts,
      jump: (shape: Partial<Shape>) => void each(shape, (part, to) => part.jump(to)),
      to: (shape: Partial<Shape>, how: Transition) => each(shape, (part, to) => animate(part, to, how)),
    };
  }, [x, y, w, h, side, edge, round, fill, grip, axes, seen]);
}
