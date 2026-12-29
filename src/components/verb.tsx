"use client";

import {
  animate,
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotionConfig,
  useTransform,
  type AnimationPlaybackControls,
  type Transition,
} from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMark, type Mark, type Shape } from "@/lib/use-mark";
import { useOS } from "./os-provider";

const HOLD = [3600, 4800, 4400, 4600]; // how long each verb stays, in milliseconds
const PAD = 0.23; // em the trim handles take on either side of the word

// The shapes the mark takes. Everything here is in em of the headline.
const TOP = 0.13;
const TALL = 1.12;
const frame = (word: number): Partial<Shape> => ({
  x: -0.06, y: TOP, w: word + 0.12, h: TALL, side: 0.026, edge: 0.026, round: 0.03, fill: 0, grip: 0,
});
const caret = (x: number): Partial<Shape> => ({
  x, y: 0.2, w: 0.055, h: 0.92, side: 0.0275, edge: 0, round: 0.015, fill: 1, grip: 0, axes: 0,
});
const clip = (word: number): Partial<Shape> => ({
  x: 0, y: TOP, w: word + PAD * 2, h: TALL, side: 0.17, edge: 0.045, round: 0.12, fill: 0, grip: 1, axes: 0,
});

/** Plays steps at their time in milliseconds. Returns how to stop. */
function script(steps: [number, () => AnimationPlaybackControls[] | void][]) {
  const runs: AnimationPlaybackControls[] = [];
  const timers = steps.map(([at, play]) => setTimeout(() => runs.push(...(play() ?? [])), at));
  return () => {
    timers.forEach(clearTimeout);
    runs.forEach((run) => run.stop());
  };
}

const emOf = (node: HTMLElement) => parseFloat(getComputedStyle(node.closest("[data-verb]")!).fontSize);

/**
 * The verb in the headline. One mark leads from each to the next: the frame that scales "build"
 * closes into the caret that types "code", which drops into the ball that sets "animate" moving,
 * which opens into the handles that trim "ship", and those become the frame again.
 */
export function Verb({ play }: { play: boolean }) {
  const { t } = useOS();
  const calm = useReducedMotionConfig();
  const mark = useMark();
  const [at, setAt] = useState(0);
  const [rough, setRough] = useState(false); // still in code, or not trimmed yet
  const [leaving, setLeaving] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const size = useRef<HTMLSpanElement>(null);
  const word = t.hero.verbs[at];
  const [before, after] = t.hero.trim;

  const next = useCallback(() => {
    const to = (at + 1) % HOLD.length;
    setAt(to);
    setRough(to === 1 || to === 3);
    setLeaving(false);
  }, [at]);
  const done = useCallback(() => setRough(false), []);

  useEffect(() => {
    if (!play || calm || leaving) return;
    const id = setTimeout(at === 0 ? () => setLeaving(true) : next, HOLD[at]);
    return () => clearTimeout(id);
  }, [at, play, calm, leaving, next]);

  // Give the word its exact width, in em so it survives a resize, and slide the rest over.
  useLayoutEffect(() => {
    const [outer, inner] = [box.current, size.current];
    if (!outer || !inner) return;
    const em = inner.offsetWidth / parseFloat(getComputedStyle(outer).fontSize);
    if (!outer.style.width) {
      outer.style.width = `${em}em`;
      return;
    }
    const run = animate(
      outer,
      { width: [outer.style.width, `${em}em`] },
      { type: "spring", duration: 0.55, bounce: 0.15 },
    );
    return () => run.stop();
  }, [word, rough]);

  return (
    <span ref={box} data-verb aria-hidden className="relative inline-block">
      <span
        ref={size}
        className={`invisible inline-block ${at === 1 && rough ? "verb-mono" : ""}`}
        style={{ paddingInline: at === 3 ? `${PAD}em` : 0 }}
      >
        {!rough ? word : at === 1 ? `<${word}/>` : before + word + after}
      </span>
      <AnimatePresence initial={false}>
        <motion.span
          key={at}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="absolute top-0 left-0"
        >
          {at === 0 && <Build word={word} mark={mark} leaving={leaving} onLeft={next} />}
          {at === 1 && <Code word={word} mark={mark} onDone={done} />}
          {at === 2 && <Animate word={word} mark={mark} />}
          {at === 3 && <Ship word={word} before={before} after={after} mark={mark} onDone={done} />}
        </motion.span>
      </AnimatePresence>
      <Marker mark={mark} />
    </span>
  );
}

const em = (v: number) => `${v}em`;

function Marker({ mark }: { mark: Mark }) {
  const { x, y, w, h, side, edge, round, fill, grip, axes, seen } = mark;
  const borderWidth = useMotionTemplate`${edge}em ${side}em`;
  const backgroundColor = useMotionTemplate`rgb(242 96 79 / ${fill})`;
  const middle = useTransform(side, (s) => em(-s / 2 - 0.0175));
  const line = "absolute top-1/2 h-[.3em] w-[.035em] -translate-y-1/2 rounded-full bg-white";
  const arrow = "absolute h-[.15em] w-[.3em] [clip-path:polygon(0_38%,50%_38%,50%_0,100%_50%,50%_100%,50%_62%,0_62%)]";
  return (
    <motion.span
      style={{
        x: useTransform(x, em),
        y: useTransform(y, em),
        width: useTransform(w, em),
        height: useTransform(h, em),
        borderRadius: useTransform(round, em),
        borderWidth,
        backgroundColor,
        opacity: seen,
      }}
      className="pointer-events-none absolute top-0 left-0 box-border border-solid border-[#f2604f]"
    >
      <motion.i style={{ opacity: grip, left: middle }} className={line} />
      <motion.i style={{ opacity: grip, right: middle }} className={line} />
      {/* The arrows of a 3D program: one pulls it wider, the other taller. */}
      <motion.i style={{ opacity: axes }} className={`${arrow} -bottom-[.088em] left-full bg-[#f2604f]`} />
      <motion.i
        style={{ opacity: axes }}
        className={`${arrow} bottom-full -left-[.088em] origin-[.075em_50%] -rotate-90 bg-[#2fc552]`}
      />
    </motion.span>
  );
}

/** Pulled up to size by the frame, which then closes over it and leaves as a caret. */
function Build({ word, mark, leaving, onLeft }: { word: string; mark: Mark; leaving: boolean; onLeft: () => void }) {
  const root = useRef<HTMLSpanElement>(null);
  const scale = useMotionValue(1);
  const cut = useMotionValue(20); // what is right of this is gone
  const clipPath = useMotionTemplate`polygon(-1em -1em, ${cut}em -1em, ${cut}em 2em, -1em 2em)`;
  const width = () => root.current!.offsetWidth / emOf(root.current!);

  useLayoutEffect(() => {
    if (!mark.seen.get()) return; // the very first word is just there
    const small = 0.42;
    const full = width();
    scale.jump(small);
    const grow = { type: "spring", duration: 0.75, bounce: 0.22 } as const;
    return script([
      [
        0,
        () =>
          mark.to(
            { ...frame(full * small), y: TOP + TALL * (1 - small), h: TALL * small, axes: 1 },
            { duration: 0.3, ease: "easeInOut" },
          ),
      ],
      [440, () => [...mark.to({ ...frame(full), axes: 1 }, grow), animate(scale, 1, grow)]],
      [1500, () => mark.to({ axes: 0 }, { duration: 0.25 })],
    ]);
  }, [mark, scale]);

  useEffect(() => {
    if (!leaving) return;
    const full = width();
    const wait = mark.seen.get() ? 0 : 700;
    if (wait) mark.jump(frame(full));
    cut.jump(full + 0.06);
    const close: Transition = { duration: 0.38, ease: [0.6, 0, 0.2, 1] };
    return script([
      [0, () => mark.to({ seen: 1 }, { duration: 0.18 })],
      [
        wait,
        () => [
          ...mark.to({ ...caret(0), fill: undefined }, close),
          ...mark.to({ fill: 1 }, { duration: 0.1, delay: 0.26 }),
          animate(cut, 0.02, close),
        ],
      ],
      [wait + 390, onLeft],
    ]);
  }, [leaving, mark, cut, onLeft]);

  return (
    <motion.span
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16, delay: 0.16 }}
      className="inline-block"
    >
      <motion.span
        ref={root}
        style={{ scale, clipPath, transformOrigin: `0 ${TOP + TALL}em` }}
        className="inline-block"
      >
        {word}
      </motion.span>
    </motion.span>
  );
}

/** Typed in a code font behind the caret, then set in the headline font. */
function Code({ word, mark, onDone }: { word: string; mark: Mark; onDone: () => void }) {
  const [typed, setTyped] = useState(0);
  const here = useRef<HTMLSpanElement>(null);
  const done = typed > word.length;
  useEffect(() => {
    if (done) return;
    const last = typed === word.length;
    const id = setTimeout(
      () => {
        setTyped(typed + 1);
        if (last) onDone();
      },
      typed ? (last ? 700 : 120) : 380,
    );
    return () => clearTimeout(id);
  }, [typed, done, word, onDone]);

  useLayoutEffect(() => {
    const spot = here.current!;
    const x = spot.offsetLeft / emOf(spot) + 0.03;
    const runs = mark.to({ ...caret(x), seen: 1 }, { duration: typed ? 0.07 : 0.16, ease: "easeOut" });
    return () => runs.forEach((run) => run.stop());
  }, [typed, mark]);

  useEffect(() => {
    if (!done) return;
    const blink = animate(mark.seen, [1, 1, 0, 0, 1], { duration: 0.9, times: [0, 0.5, 0.5, 1, 1], ease: "linear", repeat: 2 });
    return () => {
      blink.stop();
      mark.seen.jump(1);
    };
  }, [done, mark]);

  if (done)
    return (
      <motion.span initial={{ opacity: 0.2 }} animate={{ opacity: 1 }} className="inline-block whitespace-nowrap">
        {word}
        <span ref={here} />
      </motion.span>
    );
  return (
    <span className="verb-mono inline-block whitespace-nowrap">
      <span className="opacity-40">&lt;</span>
      <span className="text-accent-ink">{word.slice(0, typed)}</span>
      <span ref={here} className="inline-block w-[.14em]" />
      <span className="opacity-40">/&gt;</span>
    </span>
  );
}

const BALL = 0.18;

/** The caret drops into a ball that hops over flat letters. Each springs up, and it ends as the dot of the "i". */
function Animate({ word, mark }: { word: string; mark: Mark }) {
  const root = useRef<HTMLSpanElement>(null);
  const dot = word.indexOf("i");
  useLayoutEffect(() => {
    const letters = [...root.current!.querySelectorAll<HTMLElement>("[data-char]")];
    const size = emOf(root.current!);
    const x = (i: number) => (letters[i].offsetLeft + letters[i].offsetWidth / 2) / size;
    const end = letters.length - 1;
    const landings = [x(0), x(Math.ceil(end / 2)), x(end), x(dot)];
    // Between two landings it is halfway, at the top of its hop.
    const across = [mark.x.get() + BALL / 2];
    landings.forEach((to) => across.push((across[across.length - 1] + to) / 2, to));
    const heights = [0.5, -0.2, 0.62, -0.25, 0.62, -0.25, 0.62, -0.45, 0.29];
    const time = { duration: 1.75, delay: 0.05 };
    const runs = [
      ...mark.to(
        { w: BALL, h: BALL, round: BALL / 2, side: 0, edge: 0, fill: 1, grip: 0, axes: 0, seen: 1 },
        { duration: 0.16 },
      ),
      animate(mark.x, across.map((v) => v - BALL / 2), { ...time, ease: "linear" }),
      animate(mark.y, heights.map((v) => v - BALL / 2), {
        ...time,
        ease: heights.slice(1).map((_, i) => (i % 2 ? ("easeIn" as const) : ("easeOut" as const))),
      }),
    ];
    return () => runs.forEach((run) => run.stop());
  }, [dot, mark]);
  return (
    <span ref={root} className="relative inline-block whitespace-nowrap">
      {[...word].map((char, i) => (
        <motion.span
          key={i}
          data-char
          initial={{ scaleY: 0.07, opacity: 0 }}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={{
            type: "spring",
            duration: 0.75,
            bounce: 0.6,
            delay: 0.42 + (i / (word.length - 1)) * 0.86,
            opacity: { duration: 0.15, delay: 0.12 },
          }}
          style={{ originY: 0.8 }}
          className="inline-block"
        >
          {i === dot ? "ı" : char}
        </motion.span>
      ))}
    </span>
  );
}

/** The dot opens into the handles of a video clip, and one of them cuts the word to length. */
function Ship({
  word,
  before,
  after,
  mark,
  onDone,
}: {
  word: string;
  before: string;
  after: string;
  mark: Mark;
  onDone: () => void;
}) {
  const kept = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(PAD);
  // Only what is between the handles shows. The word moves below them, so its place counts too.
  const clipPath = useTransform(() => {
    const left = mark.x.get() + PAD - x.get();
    const right = Math.max(left, mark.x.get() + mark.w.get() - PAD - x.get());
    return `polygon(${left}em -1em, ${right}em -1em, ${right}em 2em, ${left}em 2em)`;
  });
  useLayoutEffect(() => {
    const size = emOf(kept.current!);
    const full = kept.current!.parentElement!.offsetWidth / size;
    const lost = kept.current!.offsetLeft / size;
    const short = kept.current!.offsetWidth / size;
    const trim: Transition = { duration: 0.55, ease: [0.6, 0, 0.2, 1] };
    x.jump(PAD);
    return script([
      [0, () => mark.to({ ...clip(full), seen: 1 }, { duration: 0.45, ease: [0.3, 0, 0.1, 1] })],
      [
        1150,
        () => {
          onDone();
          return [...mark.to(clip(short), trim), animate(x, PAD - lost, trim)];
        },
      ],
    ]);
  }, [mark, x, onDone]);
  return (
    <motion.span style={{ x: useTransform(x, em), clipPath }} className="relative inline-block whitespace-nowrap">
      {before}
      <span ref={kept}>{word}</span>
      {after}
    </motion.span>
  );
}
