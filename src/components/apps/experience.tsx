"use client";

import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { experience } from "@/data/site";
import { useOS } from "../os-provider";
import { WidgetWindow } from "./widget-window";

/** Marks the job I have now. */
export function WorkingNow() {
  const { t } = useOS();
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#34c759]/18 px-2 py-0.5 text-[11px] font-semibold text-[#176b30] dark:text-[#6fdd8b]">
      <span className="size-1.5 rounded-full bg-[#34c759]" />
      {t.workingNow}
    </span>
  );
}

/** One step at a time, newest first, below a row of years to pick from. */
export function Experience() {
  const { t, lang, openApp } = useOS();
  const [{ at, by }, setAt] = useState({ at: 0, by: 0 });
  const years = useRef<HTMLOListElement>(null);
  const step = experience[at];

  const go = (to: number) => {
    setAt({ at: to, by: Math.sign(to - at) });
    const list = years.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ left: (list.children[to] as HTMLElement).offsetLeft, behavior: calm ? "instant" : "smooth" });
  };
  const arrow =
    "grid size-11 place-items-center rounded-full bg-accent text-white transition-transform active:scale-95 disabled:bg-chip disabled:text-soft";

  return (
    <WidgetWindow
      id="experience"
      title={t.experience}
      footer={
        <>
          <span aria-live="polite" className="text-sm text-soft tabular-nums">
            {t.photoAt(at + 1, experience.length)}
          </span>
          <span className="flex gap-2">
            <button type="button" aria-label={t.prev} disabled={!at} onClick={() => go(at - 1)} className={arrow}>
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" aria-label={t.next} disabled={at === experience.length - 1} onClick={() => go(at + 1)} className={arrow}>
              <ChevronRight className="size-5" />
            </button>
          </span>
        </>
      }
    >
      {/* The space at the end lets the last year come all the way to the left. */}
      <ol
        ref={years}
        className="relative mx-5 flex shrink-0 overflow-x-auto overscroll-contain pb-3 [scrollbar-width:none] after:w-[calc(100%-11rem)] after:shrink-0 lg:mx-8"
      >
        {experience.map((s, i) => (
          <li key={s.title.en} className="w-44 shrink-0">
            <button
              type="button"
              aria-current={i === at ? "step" : undefined}
              onClick={() => go(i)}
              className="block w-full pr-3 text-left -outline-offset-2 text-soft transition-colors aria-[current]:text-ink"
            >
              <span className="mb-3 flex h-3 items-center">
                <span className={`size-2.5 shrink-0 rounded-full transition-colors ${i === at ? "bg-accent" : "bg-ghost"}`} />
                <span className="ml-2 -mr-1 h-px flex-1 bg-line" />
              </span>
              <span className="block text-5xl leading-none font-semibold tracking-tight tabular-nums">{s.year}</span>
              <span className="mt-2 block truncate text-sm font-medium">{s.title[lang]}</span>
            </button>
          </li>
        ))}
      </ol>
      {/* A new one for every step, so each starts at its top. */}
      <motion.div
        key={at}
        tabIndex={0}
        role="group"
        aria-label={step.title[lang]}
        initial={by ? { opacity: 0, x: by * 28 } : false}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: "spring", bounce: 0, duration: 0.4 }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-3 pb-4 [scrollbar-width:none] lg:px-8"
      >
        <h3 className="text-xl font-semibold tracking-tight text-balance">{step.role[lang]}</h3>
        <p className="mt-0.5 text-[15px]">{step.place}</p>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-soft">
          {!at && <WorkingNow />}
          {step.when[lang]}
        </p>
        <ul className="mt-4 max-w-prose list-disc space-y-1.5 pl-4 text-[15px] leading-snug marker:text-soft">
          {step.points[lang].map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        {!at && (
          <button
            type="button"
            onClick={() => openApp("stack")}
            className="mt-3 inline-flex h-9 items-center gap-1 text-[15px] font-medium text-accent-ink hover:underline"
          >
            {t.seeStack}
            <ChevronRight className="size-4" />
          </button>
        )}
        {step.project && (
          <Link
            href={`/${lang}/work/${step.project}`}
            scroll={false}
            className="mt-3 inline-flex h-9 items-center gap-1 text-[15px] font-medium text-accent-ink hover:underline"
          >
            {t.seeProject}
            <ArrowUpRight className="size-4" />
          </Link>
        )}
        {step.photos.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {step.photos.map((photo) => (
              <Image
                key={photo.src}
                src={photo.src}
                alt={photo.alt[lang]}
                width={photo.w}
                height={photo.h}
                sizes="(min-width: 640px) 26rem, 90vw"
                className="h-auto w-full rounded-2xl bg-side"
              />
            ))}
          </div>
        )}
      </motion.div>
    </WidgetWindow>
  );
}
