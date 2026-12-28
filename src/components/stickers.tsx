"use client";

import { motion, useMotionValue, useSpring, useTransform, useVelocity } from "motion/react";
import { useOS } from "./os-provider";

type Art = "tape" | "helmet" | "mountain" | "pad" | "ball";

// Centres, in percent of the stage. The narrow spots stay above and below the text.
const spots: { art: Art; wide: [number, number]; narrow: [number, number]; tilt: number }[] = [
  { art: "tape", wide: [22, 15], narrow: [19, 17], tilt: -11 },
  { art: "helmet", wide: [83, 25], narrow: [80, 20], tilt: 9 },
  { art: "mountain", wide: [7.5, 46], narrow: [50, 12], tilt: -7 },
  { art: "pad", wide: [90, 60], narrow: [76, 87], tilt: 12 },
  { art: "ball", wide: [9, 82], narrow: [20, 88], tilt: 8 },
];

/** Things from my projects, cut out as stickers. They can be dragged around. */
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
      className="block size-full"
    >
      <svg viewBox="-10 -10 140 140" aria-hidden className="sticker size-full">
        <g className="sticker-edge">{arts[art]}</g>
        {arts[art]}
      </svg>
    </motion.span>
  );
}

const arts: Record<Art, React.ReactNode> = {
  tape: (
    <>
      <rect x="4" y="24" width="112" height="72" rx="9" fill="#25233f" />
      <rect x="16" y="32" width="88" height="25" rx="4" fill="#fff4e4" />
      <path d="M16 45h88v4H16z" fill="#ff5a45" />
      <path d="M16 51h88v4H16z" fill="#ffb03a" />
      <path d="M24 39h46" stroke="#25233f" strokeWidth="3" strokeLinecap="round" />
      <rect x="28" y="64" width="64" height="22" rx="11" fill="#100f20" />
      <circle cx="42" cy="75" r="8" fill="#e9e6ff" />
      <circle cx="78" cy="75" r="8" fill="#e9e6ff" />
      <circle cx="42" cy="75" r="3" fill="#100f20" />
      <circle cx="78" cy="75" r="3" fill="#100f20" />
      <path d="M52 71h16v8H52z" fill="#6b4a3a" />
    </>
  ),
  helmet: (
    <>
      <path d="M8 70C4 36 28 12 62 13c30 1 50 24 50 50 0 9-2 15-6 21l-32 2-10 18c-24 4-46-2-52-14-2-5-3-13-4-20z" fill="#e8281b" />
      <path d="M30 21c10-6 21-8 32-8 14 0 26 5 35 14L44 44C35 40 30 32 30 21z" fill="#fff" />
      <path d="M36 17c8-3 17-4 26-4 9 0 17 2 24 6L48 33c-6-3-10-8-12-16z" fill="#ffc42e" />
      <path d="M60 46h49c3 6 3 13 2 20l-46 2c-9 0-15-5-15-12 0-6 4-10 10-10z" fill="#1c2030" />
      <path d="M66 51h36c1 2 1 4 1 6H62c-3 0-3-6 4-6z" fill="#6d86b8" />
      <circle cx="28" cy="66" r="6" fill="#a5150c" />
      <path d="M72 78h32" stroke="#a5150c" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  mountain: (
    <>
      <circle cx="84" cy="32" r="18" fill="#ffb03a" />
      <path d="M44 100L80 40c2-3 6-3 8 0l28 52c2 4 0 8-5 8z" fill="#2c6e6a" />
      <path d="M8 100c-5 0-7-4-5-8L43 22c2-4 7-4 9 0l42 70c2 4 0 8-5 8z" fill="#1d4d57" />
      <path d="M31 43l12-21c2-4 7-4 9 0l13 22-9 7-8-7-8 8z" fill="#fff" />
      <path d="M10 100c12-10 24-9 34-4s24 4 40-2c8-3 18-2 24 2 0 3-3 4-6 4z" fill="#7cc48a" />
    </>
  ),
  pad: (
    <>
      <path d="M34 30h52c18 0 27 16 31 42 2 15-4 23-13 23-8 0-13-6-19-15H35C29 89 24 95 16 95 7 95 1 87 3 72c4-26 13-42 31-42z" fill="#3a6fe0" />
      <path d="M34 30h52c9 0 16 4 21 12H13c5-8 12-12 21-12z" fill="#6f9bff" />
      <path d="M29 48h10v8h8v10h-8v8H29v-8h-8V56h8z" fill="#fff" />
      <circle cx="86" cy="50" r="5.5" fill="#ffc42e" />
      <circle cx="97" cy="61" r="5.5" fill="#ff5a45" />
      <circle cx="75" cy="61" r="5.5" fill="#fff" />
      <circle cx="86" cy="72" r="5.5" fill="#5fd39a" />
      <path d="M55 50h10" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  ball: (
    <>
      <circle cx="60" cy="60" r="50" fill="#fff" stroke="#1d1d2b" strokeWidth="4" />
      <path d="M60 41l18 13-7 21H49l-7-21z" fill="#1d1d2b" />
      <path d="M60 41V24M78 54l17-6M71 75l11 15M49 75L38 90M42 54l-17-6" stroke="#1d1d2b" strokeWidth="4" />
      <path d="M46 12c9-3 19-3 28 0L60 25zM109 50c2 10 0 20-4 28L93 65l2-17zM84 104c-5 4-11 5-17 6l15-20 11 3zM36 104c5 4 11 5 17 6L38 90l-11 3zM11 50c-2 10 0 20 4 28l12-13-2-17z" fill="#1d1d2b" />
    </>
  ),
};
