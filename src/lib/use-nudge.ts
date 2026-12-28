import { animate, useMotionValue, useReducedMotionConfig } from "motion/react";
import { useEffect, useMemo, useRef } from "react";

const LIFT = -5; // px it rises under the pointer
const SLACK = 4; // px of movement before a press counts as a drag

/**
 * How something reacts to a hand: it lifts under the pointer, sinks when pressed, and can be
 * pulled up. It follows upwards, resists downwards, and falls back when let go.
 * `style` goes on what moves and `hand` on the button, which can be two different elements.
 */
export function useNudge(active: boolean) {
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const calm = useReducedMotionConfig();
  const over = useRef(false);
  const from = useRef<number | null>(null);
  const dragged = useRef(false);

  const { settle, hand } = useMemo(() => {
    const go = (toY: number, toScale: number, bounce: number) => {
      const spring = { type: "spring", duration: 0.45, bounce } as const;
      animate(y, toY, spring);
      animate(scale, toScale, spring);
    };
    const settle = () => (over.current && !calm ? go(LIFT, 1.02, 0.3) : go(0, 1, 0.3));
    const release = () => {
      if (from.current === null) return;
      from.current = null;
      settle();
    };
    return {
      settle,
      hand: {
        onPointerEnter: (e: React.PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          over.current = true;
          if (from.current === null) settle();
        },
        onPointerLeave: () => {
          over.current = false;
          if (from.current === null) settle();
        },
        onPointerDown: (e: React.PointerEvent) => {
          if (e.button || calm) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          from.current = e.clientY;
          dragged.current = false;
          go(0, 0.95, 0);
        },
        onPointerMove: (e: React.PointerEvent) => {
          if (from.current === null) return;
          const moved = e.clientY - from.current;
          if (Math.abs(moved) > SLACK) dragged.current = true;
          if (!dragged.current) return;
          y.stop();
          y.set(moved < 0 ? moved : 26 * (1 - Math.exp(-moved / 90)));
        },
        onPointerUp: release,
        onPointerCancel: release,
        // Letting go after a pull is not a click.
        onClickCapture: (e: React.MouseEvent) => {
          if (dragged.current) e.stopPropagation();
          dragged.current = false;
        },
      },
    };
  }, [y, scale, calm]);

  useEffect(() => {
    if (active) return;
    over.current = false;
    from.current = null;
    settle();
  }, [active, settle]);

  return { style: { y, scale }, hand };
}
