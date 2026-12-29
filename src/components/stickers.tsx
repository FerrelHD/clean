"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotionConfig,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { useRef } from "react";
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
      data-art={s.art}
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

/**
 * The part of a sticker on one side of a fold, as a clip path. The fold runs across `angle`, at
 * `d` pixels from the middle of a box of `w` by `h`.
 */
function side(w: number, h: number, angle: number, d: number, beyond: boolean) {
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const far = (w + h) * (beyond ? 1 : -1);
  const at = (u: number, v: number) => `${w / 2 + ux * u - uy * v}px ${h / 2 + uy * u + ux * v}px`;
  return `polygon(${at(d, w + h)}, ${at(d, -w - h)}, ${at(far, -w - h)}, ${at(far, w + h)})`;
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

  // Where it is picked up, it peels off: that part folds over and shows its paper back.
  const calm = useReducedMotionConfig();
  const front = useRef<HTMLImageElement>(null);
  const peel = useMotionValue(0);
  const fold = useRef({ w: 0, h: 0, angle: 0, reach: 0 });
  const line = () => fold.current.reach * (1 - peel.get() * 0.68);
  const lift = (to: number) => {
    if (calm) peel.jump(to);
    else animate(peel, to, { type: "spring", duration: to ? 0.45 : 0.35, bounce: to ? 0.25 : 0 });
  };
  const pickUp = (e: MouseEvent | TouchEvent | PointerEvent) => {
    const el = front.current;
    if (!el || !("clientX" in e)) return;
    const { offsetWidth: w, offsetHeight: h } = el;
    const at = el.getBoundingClientRect();
    const angle =
      Math.atan2(e.clientY - at.y - at.height / 2, e.clientX - at.x - at.width / 2) - (rotate.get() * Math.PI) / 180;
    fold.current = { w, h, angle, reach: (Math.abs(Math.cos(angle)) * w + Math.abs(Math.sin(angle)) * h) / 2 };
    lift(1);
  };
  const stuck = useTransform(() => {
    const { w, h, angle } = fold.current;
    return peel.get() > 0.01 ? side(w, h, angle, line(), false) : "none";
  });
  const loose = useTransform(() => {
    const { w, h, angle } = fold.current;
    // A pixel more than its share, or the drawing shines through along the fold.
    return peel.get() > 0.01 ? side(w, h, angle, line() - 1, true) : "inset(50%)";
  });
  // The loose part, mirrored in the fold.
  const mirror = useTransform(() => {
    peel.get();
    const [c, s, d] = [Math.cos(fold.current.angle), Math.sin(fold.current.angle), line()];
    return `matrix(${1 - 2 * c * c}, ${-2 * c * s}, ${-2 * c * s}, ${1 - 2 * s * s}, ${2 * d * c}, ${2 * d * s})`;
  });
  const shade = useTransform(() => {
    const { w, h, angle } = fold.current;
    peel.get();
    const from = Math.abs(Math.cos(angle)) * w + Math.abs(Math.sin(angle)) * h;
    const start = from / 2 + line();
    return `linear-gradient(${angle + Math.PI / 2}rad, #b9b9bd ${start}px, #f4f4f5 ${start + from * 0.12}px, #dcdce0 ${from}px)`;
  });
  return (
    <motion.span
      drag
      dragConstraints={stage}
      dragElastic={0.18}
      dragMomentum={false}
      whileHover={{ scale: 1.06 }}
      whileDrag={{ scale: 1.14, zIndex: 5 }}
      onDragStart={pickUp}
      onDragEnd={() => lift(0)}
      style={{ x, rotate }}
      data-cursor={t.cursor.drag}
      className="grid size-full place-items-center"
    >
      <span className="relative block w-full">
        <motion.img
          ref={front}
          src={`/stickers/${art}.svg`}
          alt=""
          draggable={false}
          style={{ clipPath: stuck }}
          className="sticker"
        />
        <span aria-hidden className="sticker-back">
          <motion.span
            style={{
              clipPath: loose,
              transform: mirror,
              backgroundImage: shade,
              maskImage: `url(/stickers/${art}.svg)`,
            }}
          />
        </span>
      </span>
    </motion.span>
  );
}
