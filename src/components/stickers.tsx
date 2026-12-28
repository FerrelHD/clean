"use client";

import { motion, useMotionValue, useSpring, useTransform, useVelocity } from "motion/react";
import { useOS } from "./os-provider";

type Art = "tape" | "helmet" | "mountain" | "pad" | "depok";

// Centres, in percent of the stage, all clear of the text: above it, below it, or right of its
// short lines. `size` is relative, as five equal stickers look like a set of icons.
const spots: { art: Art; wide: [number, number]; narrow: [number, number]; tilt: number; size: number }[] = [
  { art: "tape", wide: [21, 15], narrow: [20, 16], tilt: -9, size: 1 },
  { art: "depok", wide: [80, 17], narrow: [71, 13], tilt: 7, size: 1.24 },
  { art: "helmet", wide: [87, 41], narrow: [45, 20.5], tilt: 10, size: 0.92 },
  { art: "mountain", wide: [10, 86], narrow: [22, 88], tilt: -6, size: 1.08 },
  { art: "pad", wide: [73, 83], narrow: [74, 87], tilt: 13, size: 0.98 },
];

/** Things from my projects and my city, drawn with a marker and cut out. They can be dragged around. */
export function Stickers({ stage }: { stage: React.RefObject<HTMLElement | null> }) {
  return spots.map((s) => (
    <span
      key={s.art}
      data-fly="sticker"
      style={
        {
          "--wx": `${s.wide[0]}%`,
          "--wy": `${s.wide[1]}%`,
          "--nx": `${s.narrow[0]}%`,
          "--ny": `${s.narrow[1]}%`,
          "--size": s.size,
        } as React.CSSProperties
      }
      className="sticker-spot opacity-0"
    >
      <Sticker art={s.art} tilt={s.tilt} stage={stage} />
    </span>
  ));
}

function Sticker({ art, tilt, stage }: { art: Art; tilt: number; stage: React.RefObject<HTMLElement | null> }) {
  const { t } = useOS();
  const x = useMotionValue(0);
  // It swings behind the hand: the faster the drag, the more it leans.
  const lean = useSpring(useTransform(useVelocity(x), [-1400, 1400], [-26, 26]), {
    stiffness: 260,
    damping: 14,
  });
  const rotate = useTransform(lean, (v) => v + tilt);
  return (
    <motion.span
      drag
      dragConstraints={stage}
      dragElastic={0.18}
      dragMomentum={false}
      whileHover={{ scale: 1.06 }}
      whileDrag={{ scale: 1.14, zIndex: 5 }}
      style={{ x, rotate }}
      data-cursor={t.cursor.drag}
      className="grid size-full place-items-center"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a small drawing, nothing to optimise */}
      <img src={`/stickers/${art}.svg`} alt="" draggable={false} className="sticker" />
    </motion.span>
  );
}
