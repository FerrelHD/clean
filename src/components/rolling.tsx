import { animate, motion, useMotionValue, useReducedMotionConfig, useTransform } from "motion/react";
import { useEffect, useRef } from "react";

const strip = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

/** Text whose digits roll to their new value, each the shorter way round. */
export function Rolling({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex">
        {[...text].map((char, i) =>
          /\d/.test(char) ? <Digit key={i} value={Number(char)} order={i} /> : <span key={i}>{char}</span>,
        )}
      </span>
    </>
  );
}

function Digit({ value, order }: { value: number; order: number }) {
  const at = useMotionValue(value);
  const calm = useReducedMotionConfig();
  const last = useRef(value);
  useEffect(() => {
    if (last.current === value) return;
    const steps = ((value - last.current + 15) % 10) - 5;
    last.current = value;
    const run = animate(at, Math.round(at.get()) + steps, {
      type: "spring",
      duration: calm ? 0 : 0.7,
      bounce: 0.12,
      delay: calm ? 0 : order * 0.03,
    });
    // Interrupted halfway, it still has to end on the right digit.
    return () => {
      run.stop();
      at.jump(value);
    };
  }, [value, order, calm, at]);
  const y = useTransform(at, (v) => `${(-(((v % 10) + 10) % 10) / strip.length) * 100}%`);
  return (
    <span className="relative inline-block h-[1lh] overflow-x-visible overflow-y-clip">
      <motion.span className="block" style={{ y }}>
        {strip.map((n, i) => (
          <span key={i} className="block">
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}
