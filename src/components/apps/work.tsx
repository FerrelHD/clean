"use client";

import { AppWindow as WindowIcon, Boxes, BrainCircuit, LayoutGrid, Palette, Search, X } from "lucide-react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotionConfig } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { logos } from "@/data/logos";
import { kinds, projectLine, projects, uses, type Kind } from "@/data/projects";
import { packed } from "../folder";
import { LogoTile, TrafficLights } from "../icons";
import { fitDesk } from "@/lib/timeline";
import { useWide } from "@/lib/use-wide";
import { useOS } from "../os-provider";

const icons = {
  all: LayoutGrid,
  web: WindowIcon,
  creative: Palette,
  ml: BrainCircuit,
  games: Boxes,
};

const easeOut = [0.22, 1, 0.36, 1] as const;

/** How the projects that stay glide to their new places. */
const glide = { type: "spring", visualDuration: 0.42, bounce: 0.18 } as const;
const away = { opacity: 0, scale: 0.8 };
const none = { duration: 0 };

export function Work() {
  const { t, lang, minimizeApp, tech, setTech } = useOS();
  const wide = useWide();
  const calm = useReducedMotionConfig();
  const [kind, setKind] = useState<Kind | "all">("all");
  const [query, setQuery] = useState("");
  // A technology is looked for in all of them.
  const [before, setBefore] = useState(tech);
  if (before !== tech) {
    setBefore(tech);
    if (tech) {
      setKind("all");
      setQuery("");
    }
  }
  const scroller = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const q = query.trim().toLowerCase();
  const shown = projects.filter(
    (p) =>
      (kind === "all" || p.kind === kind) &&
      (!tech || uses(p, tech)) &&
      `${p.title} ${projectLine(p, lang)} ${p.tech.join(" ")} ${p.year}`.toLowerCase().includes(q),
  );
  // The desktop is as tall as the list on small screens, and would be out of place until its observer
  // sees the change. The projects are measured before that, and would come flying from far away.
  useLayoutEffect(fitDesk, [kind, q, tech]);
  const label = (k: Kind | "all") => (k === "all" ? t.all : t.kinds[k]);
  // Nobody sees it start afresh in the folder, and the cards need its places right after.
  const still = calm || packed.get() === 1;
  /** To the start of the list, with the tab of this kind in the middle of its row. */
  const show = useCallback((next: Kind | "all", behavior: ScrollBehavior) => {
    scroller.current!.scrollTo({ top: 0 });
    const tab = row.current!.querySelector<HTMLElement>(`[data-kind=${next}]`)!;
    row.current!.scrollTo({ left: tab.offsetLeft - (row.current!.clientWidth - tab.offsetWidth) / 2, behavior });
  }, []);
  const selectKind = (next: Kind | "all") => {
    setKind(next);
    setTech(null);
    show(next, still ? "instant" : "smooth");
  };
  useEffect(() => {
    if (tech) show("all", "instant");
  }, [tech, show]);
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
        <motion.div ref={row} layoutScroll className="flex gap-1 overflow-x-auto p-3 [scrollbar-width:none] lg:flex-col lg:p-0">
          {(["all", ...kinds] as const).map((k) => {
            const Icon = icons[k];
            const count = k === "all" ? projects.length : projects.filter((p) => p.kind === k).length;
            const active = kind === k;
            return (
              <button
                key={k}
                data-kind={k}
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
        </motion.div>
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
                key={tech ?? kind}
                initial={calm ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={calm ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: easeOut }}
                className="truncate font-medium text-soft"
              >
                {tech ? logos[tech].name : label(kind)}
              </motion.span>
            </AnimatePresence>
          </h2>
          <label className="flex h-11 w-full items-center gap-2 rounded-full bg-side px-4 shadow-[inset_0_0_0_1px_var(--line)] focus-within:outline-2 focus-within:outline-accent lg:h-9 lg:w-56">
            <Search className="size-4 shrink-0 text-soft" />
            {/* A picked technology is part of the search, as a token in front of what is typed. */}
            <AnimatePresence initial={false}>
              {tech && (
                <motion.button
                  key={tech}
                  type="button"
                  aria-label={`${t.clear} ${logos[tech].name}`}
                  onClick={() => setTech(null)}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6, transition: still ? none : { duration: 0.12 } }}
                  transition={still ? none : glide}
                  className="-ml-1 flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-accent/12 pr-1.5 pl-1 text-xs font-medium whitespace-nowrap text-accent-ink lg:h-6"
                >
                  <LogoTile id={tech} className="size-5 lg:size-4" />
                  {logos[tech].name}
                  <X className="size-3" />
                </motion.button>
              )}
            </AnimatePresence>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Backspace" && !query && setTech(null)}
              placeholder={tech ? "" : t.search}
              aria-label={t.search}
              className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-soft lg:text-sm"
            />
          </label>
        </div>
        <motion.div ref={scroller} layoutScroll data-list className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          <ul className="relative grid grid-cols-2 items-stretch gap-x-3.5 gap-y-6 p-4 pt-1 pb-28 lg:grid-cols-3 lg:content-start lg:gap-x-5 lg:gap-y-6 lg:pb-6">
            {/* What fits glides to its new place, what doesn't shrinks away, and what is new grows in. */}
            <AnimatePresence mode="popLayout" initial={false}>
              {shown.map((p, i) => (
                <motion.li
                  key={p.slug}
                  layout="position"
                  layoutDependency={`${kind} ${tech} ${q}`}
                  initial={away}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ ...away, transition: still ? none : { duration: 0.2, ease: easeOut } }}
                  transition={still ? none : { ...glide, opacity: { duration: 0.2, delay: 0.06 } }}
                  data-project={p.slug}
                  className="project-item flex"
                >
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
                </motion.li>
              ))}
              {!shown.length && (
                <motion.li
                  key="none"
                  role="status"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: still ? none : { duration: 0.2, delay: 0.12 } }}
                  exit={{ opacity: 0, transition: still ? none : { duration: 0.1 } }}
                  className="col-span-full py-16 text-center text-soft"
                >
                  {t.noResults}
                </motion.li>
              )}
            </AnimatePresence>
          </ul>
        </motion.div>
      </div>
    </section>
  );
}
