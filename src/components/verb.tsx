"use client";

import { animate, AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useOS } from "./os-provider";

const HOLD = [4200, 5200, 4600]; // how long each verb stays, in milliseconds

/** The verb in the headline. Each one arrives in the way it means. */
export function Verb({ play }: { play: boolean }) {
  const { t } = useOS();
  const calm = useReducedMotionConfig();
  const [at, setAt] = useState(0);
  const [mono, setMono] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const size = useRef<HTMLSpanElement>(null);
  const word = t.hero.verbs[at];

  useEffect(() => {
    if (!play || calm) return;
    const id = setTimeout(() => {
      setAt((at + 1) % 3);
      setMono((at + 1) % 3 === 1);
    }, HOLD[at]);
    return () => clearTimeout(id);
  }, [at, play, calm]);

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
  }, [word, mono]);

  const Now = [Build, Code, Animate][at];
  return (
    <span ref={box} aria-hidden className="relative inline-block">
      <span ref={size} className={`invisible inline-block ${mono ? "verb-mono" : ""}`}>
        {mono ? `<${word}/>` : word}
      </span>
      <AnimatePresence initial={false}>
        <motion.span
          key={at}
          exit={{ opacity: 0, y: "-.25em" }}
          transition={{ duration: 0.16 }}
          className="absolute top-0 left-0"
        >
          <Now word={word} onDone={() => setMono(false)} />
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

type Props = { word: string; onDone: () => void };

/** Letters fall one by one as blocks and stack into the word. */
function Build({ word }: Props) {
  return [...word].map((char, i) => (
    <motion.span
      key={i}
      initial={{ y: "-1.500em", rotate: i % 2 ? 16 : -16, opacity: 0 }}
      animate={{ y: "0em", rotate: 0, opacity: 1 }}
      transition={{
        type: "spring",
        duration: 0.6,
        bounce: 0.42,
        delay: 0.12 + i * 0.09,
        opacity: { duration: 0.05, delay: 0.12 + i * 0.09 },
      }}
      className="relative inline-block"
    >
      <motion.span
        initial={{ opacity: 1, scale: 1 }}
        animate={{ opacity: 0, scale: 1.05 }}
        transition={{ duration: 0.35, delay: 1.15 + i * 0.05 }}
        className={`absolute inset-x-[.01em] top-[.14em] bottom-[.12em] -z-1 rounded-[.12em] ${i % 2 ? "bg-[#ffb4a8] dark:bg-[#8c2419]" : "bg-[#ff8a78] dark:bg-[#b32a1b]"}`}
      />
      {char}
    </motion.span>
  ));
}

/** Typed in a code font, then set in the headline font. */
function Code({ word, onDone }: Props) {
  const [typed, setTyped] = useState(0);
  const done = typed > word.length;
  useEffect(() => {
    if (done) return;
    const last = typed === word.length;
    const id = setTimeout(
      () => {
        setTyped(typed + 1);
        if (last) onDone();
      },
      typed ? (last ? 850 : 105) : 420,
    );
    return () => clearTimeout(id);
  }, [typed, done, word, onDone]);
  if (done)
    return (
      <motion.span initial={{ opacity: 0.2 }} animate={{ opacity: 1 }} className="inline-block">
        {word}
      </motion.span>
    );
  return (
    <span className="verb-mono inline-block">
      <span className="opacity-40">&lt;</span>
      <span className="text-accent-ink">{word.slice(0, typed)}</span>
      <span className="caret" />
      <span className="opacity-40">/&gt;</span>
    </span>
  );
}

/** A ball hops over flat letters, each springs up, and it ends as the dot of the "i". */
function Animate({ word }: Props) {
  const root = useRef<HTMLSpanElement>(null);
  const ball = useRef<HTMLSpanElement>(null);
  const dot = word.indexOf("i");
  useLayoutEffect(() => {
    const letters = root.current?.querySelectorAll<HTMLElement>("[data-char]");
    if (!letters || !ball.current) return;
    const em = parseFloat(getComputedStyle(letters[0]).fontSize);
    const x = (i: number) => (letters[i].offsetLeft + letters[i].offsetWidth / 2) / em;
    const end = letters.length - 1;
    const stops = [x(0) - 0.5, x(0), (x(0) + x(Math.ceil(end / 2))) / 2, x(Math.ceil(end / 2)), (x(end) + x(Math.ceil(end / 2))) / 2, x(end), (x(end) + x(dot)) / 2, x(dot)];
    const heights = [-0.2, 0.62, -0.25, 0.62, -0.25, 0.62, -0.45, 0.29];
    const runs = [
      animate(
        ball.current,
        { x: stops.map((v) => `${v.toFixed(3)}em`) },
        { duration: 1.5, delay: 0.1, ease: "linear" },
      ),
      animate(
        ball.current,
        { y: heights.map((v) => `${v}em`) },
        {
          duration: 1.5,
          delay: 0.1,
          ease: heights.slice(1).map((_, i) => (i % 2 ? ("easeOut" as const) : ("easeIn" as const))),
        },
      ),
    ];
    return () => runs.forEach((run) => run.stop());
  }, [dot]);
  return (
    <span ref={root} className="relative inline-block">
      {[...word].map((char, i) => (
        <motion.span
          key={i}
          data-char
          initial={{ scaleY: 0.07 }}
          animate={{ scaleY: 1 }}
          transition={{ type: "spring", duration: 0.75, bounce: 0.6, delay: 0.3 + i * 0.12 }}
          style={{ originY: 0.8 }}
          className="inline-block"
        >
          {i === dot ? "ı" : char}
        </motion.span>
      ))}
      <span
        ref={ball}
        className="absolute top-[-.09em] left-[-.09em] size-[.18em] rounded-full bg-[#f2604f] [transform:translate(-9em,0)]"
      />
    </span>
  );
}
