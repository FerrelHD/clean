"use client";

import { AppWindow as WindowIcon, Boxes, BrainCircuit, LayoutGrid, Search, Sparkles } from "lucide-react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotionConfig } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { kinds, projectLine, projects, type Kind } from "@/data/projects";
import { packed } from "../folder";
import { TrafficLights } from "../icons";
import { useWide } from "@/lib/use-wide";
import { useOS } from "../os-provider";

const icons = {
  all: LayoutGrid,
  web: WindowIcon,
  creative: Sparkles,
  ml: BrainCircuit,
  games: Boxes,
};

const easeOut = [0.22, 1, 0.36, 1] as const;

export function Work() {
  const { t, lang, minimizeApp } = useOS();
  const wide = useWide();
  const calm = useReducedMotionConfig();
  const [kind, setKind] = useState<Kind | "all">("all");
  const [query, setQuery] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const q = query.trim().toLowerCase();
  const shown = projects.filter(
    (p) =>
      (kind === "all" || p.kind === kind) &&
      `${p.title} ${projectLine(p, lang)} ${p.tech.join(" ")} ${p.year}`.toLowerCase().includes(q),
  );
  const label = (k: Kind | "all") => (k === "all" ? t.all : t.kinds[k]);
  const selectKind = (next: Kind | "all") => {
    setKind(next);
    scroller.current?.scrollTo({ top: 0 });
  };
  // The cards that come out of the folder are the first projects, so those must be in view again.
  useMotionValueEvent(packed, "change", (away) => {
    if (!away) return;
    selectKind("all");
    setQuery("");
  });

  return (
    <section
      aria-label={t.folder}
      className="relative overflow-clip rounded-t-3xl bg-panel shadow-window lg:flex lg:h-full lg:rounded-3xl"
    >
      {/* On small screens the list scrolls by under the menu, and fades out there. Until the window
          is up at the menu this waits above it, cut off. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-22 bottom-0 z-2 lg:hidden">
        <div className="sticky top-0 h-22 bg-linear-to-b from-panel from-60% to-transparent" />
      </div>
      <aside className="lg:m-2 lg:w-52 lg:shrink-0 lg:rounded-2xl lg:bg-side lg:p-3 lg:shadow-[inset_0_0_0_1px_var(--line)]">
        <div className="hidden px-2 pt-2 pb-5 lg:block">
          <TrafficLights
            onMinimize={() => minimizeApp("work")}
            minimizeLabel={`${t.minimize} ${t.folder}`}
          />
        </div>
        <h2 className="px-4 pt-4 text-2xl font-semibold lg:hidden">{t.folder}</h2>
        <div className="flex gap-1 overflow-x-auto p-3 [scrollbar-width:none] lg:flex-col lg:p-0">
          {(["all", ...kinds] as const).map((k) => {
            const Icon = icons[k];
            const count = k === "all" ? projects.length : projects.filter((p) => p.kind === k).length;
            const active = kind === k;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={active}
                onClick={() => selectKind(k)}
                className="relative isolate flex h-10 shrink-0 items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium transition-colors hover:bg-ink/5 aria-pressed:text-white lg:h-9"
              >
                {active && (
                  <motion.span
                    layoutId="work-kind-pill"
                    transition={calm ? { duration: 0 } : { type: "spring", stiffness: 440, damping: 34 }}
                    className="absolute inset-0 -z-1 rounded-xl bg-accent"
                  />
                )}
                <Icon className={`size-4 ${active ? "" : "text-accent-ink"}`} />
                {label(k)}
                <span className="ml-auto text-xs tabular-nums opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* On small screens it sits beside the title. */}
        <div className="flex items-center justify-between gap-3 px-4 max-lg:absolute max-lg:top-2.5 max-lg:right-0 max-lg:w-56 lg:h-16 lg:shrink-0">
          <h2 className="hidden min-w-0 items-center gap-1.5 text-base font-semibold lg:flex">
            <span>{t.folder}</span>
            <span aria-hidden className="font-normal text-soft">
              /
            </span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={kind}
                initial={calm ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={calm ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: easeOut }}
                className="truncate font-medium text-soft"
              >
                {label(kind)}
              </motion.span>
            </AnimatePresence>
          </h2>
          <label className="flex h-11 w-full items-center gap-2 rounded-full bg-side px-4 shadow-[inset_0_0_0_1px_var(--line)] focus-within:outline-2 focus-within:outline-accent lg:h-9 lg:w-56">
            <Search className="size-4 shrink-0 text-soft" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search}
              aria-label={t.search}
              className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-soft lg:text-sm"
            />
          </label>
        </div>
        <div ref={scroller} data-list className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          <AnimatePresence mode="wait" initial={false}>
            <motion.ul
              key={kind}
              initial={calm ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={calm ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: easeOut }}
              className="grid grid-cols-2 items-stretch gap-x-3.5 gap-y-6 p-4 pt-1 pb-28 lg:grid-cols-3 lg:content-start lg:gap-x-5 lg:gap-y-6 lg:pb-6"
            >
              {shown.map((p, i) => (
                <li key={p.slug} data-project={p.slug} className="project-item flex">
                  <Link
                    href={`/${lang}/work/${p.slug}`}
                    scroll={false}
                    // On phones they come into view one by one, and loading each page then holds up the scroll.
                    prefetch={wide ? null : false}
                    data-cursor={t.cursor.view}
                    className="group flex h-full w-full flex-col rounded-2xl"
                  >
                    <span className="block overflow-hidden rounded-2xl bg-side shadow-[0_0_0_1px_var(--line)]">
                      <Image
                        src={`/projects/${p.slug}.webp`}
                        alt=""
                        width={640}
                        height={400}
                        sizes="(min-width: 1024px) 24vw, 46vw"
                        loading={i < 6 ? "eager" : "lazy"}
                        className="aspect-[2/1] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </span>
                    <h3 className="mt-2.5 line-clamp-2 text-[15px] leading-snug font-semibold group-hover:text-accent-ink">
                      {p.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-soft">{projectLine(p, lang)}</p>
                    <p className="mt-auto flex flex-wrap gap-1.5 pt-3 text-xs font-medium">
                      <span className="rounded-full bg-chip px-2.5 py-1">{t.kinds[p.kind]}</span>
                      <span className="rounded-full bg-chip px-2.5 py-1 tabular-nums max-sm:hidden">{p.year}</span>
                    </p>
                  </Link>
                </li>
              ))}
              {!shown.length && (
                <li role="status" className="col-span-full py-16 text-center text-soft">
                  {t.noResults}
                </li>
              )}
            </motion.ul>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
