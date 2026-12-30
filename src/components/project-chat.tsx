"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Turn } from "@/data/case-studies";
import type { Lang } from "@/lib/i18n";

// Seconds after a question comes into view: when the dots show up, and when the answer takes their place.
const DOTS = 0.45;
const REPLY = 1.25;
const pop = { type: "spring", bounce: 0.25, duration: 0.5 } as const;

/** A project told as a chat. Every question waits until it is scrolled to and the one before it has its answer. */
export function ProjectChat({ turns, lang }: { turns: Turn[]; lang: Lang }) {
  const [answers, setAnswers] = useState(0);
  return (
    <div className="mt-12 space-y-12 text-lg sm:text-xl">
      {turns.map((turn, i) => (
        <Exchange key={turn.ask.en} turn={turn} lang={lang} ready={i <= answers} onAnswer={setAnswers} order={i + 1} />
      ))}
    </div>
  );
}

/** Pictures of a phone, or taken with one, would fill the screen at the size of the others. */
function layout(pictures: { w: number; h: number }[]) {
  const tall = pictures.every((p) => p.h > p.w);
  if (pictures.length > 1) return tall ? "grid-cols-2 sm:max-w-[72%]" : "sm:grid-cols-2";
  return tall ? "max-w-60" : "sm:max-w-[80%]";
}

/** All of it has its place from the start, so nothing moves down as the answer comes in. */
function Exchange({
  turn,
  lang,
  ready,
  order,
  onAnswer,
}: {
  turn: Turn;
  lang: Lang;
  ready: boolean;
  order: number;
  onAnswer: (count: number) => void;
}) {
  const place = useRef<HTMLDivElement>(null);
  const inView = useInView(place, { once: true, margin: "0px 0px -12% 0px" });
  const seen = inView && ready;
  const calm = useReducedMotion();
  const [step, setStep] = useState<"asked" | "typing" | "answered">("asked");
  useEffect(() => {
    if (!seen) return;
    const timers = [
      setTimeout(() => setStep("typing"), DOTS * 1000),
      setTimeout(() => {
        setStep("answered");
        onAnswer(order);
      }, REPLY * 1000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [seen, onAnswer, order]);
  const answered = calm || step === "answered";
  const come = (on: boolean, order = 0) => ({
    initial: false as const,
    animate: on ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 },
    transition: calm ? { duration: 0 } : { ...pop, delay: on ? order * 0.14 : 0 },
  });
  return (
    <div className="space-y-2.5">
      <div ref={place}>
        <motion.p {...come(calm || seen)} className="bubble origin-bottom-right" data-me data-tail>
          {turn.ask[lang]}
        </motion.p>
      </div>
      <div className="relative space-y-2.5">
        {turn.replies.map((reply, i) =>
          "pictures" in reply ? (
            <motion.div
              key={i}
              {...come(answered, i)}
              className={`grid origin-bottom-left gap-3 py-1 ${layout(reply.pictures)}`}
            >
              {reply.pictures.map((p) => (
                <figure key={p.src}>
                  <Image
                    src={p.src}
                    alt={p.caption[lang]}
                    width={p.w}
                    height={p.h}
                    sizes="(min-width: 640px) 600px, 92vw"
                    className="h-auto w-full rounded-2xl bg-side shadow-[0_0_0_1px_var(--line)]"
                  />
                  <figcaption className="mt-2 px-1 text-sm text-soft">{p.caption[lang]}</figcaption>
                </figure>
              ))}
            </motion.div>
          ) : (
            <motion.p key={i} {...come(answered, i)} className="bubble origin-bottom-left" data-tail>
              {reply[lang]}
            </motion.p>
          ),
        )}
        <motion.span
          aria-hidden
          {...come(!calm && step === "typing")}
          data-tail
          className="bubble typing absolute! top-0 left-0 m-0! flex h-12 w-19! origin-bottom-left items-center justify-center gap-1.5 p-0!"
        >
          <i />
          <i />
          <i />
        </motion.span>
      </div>
    </div>
  );
}
