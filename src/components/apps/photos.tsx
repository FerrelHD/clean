"use client";

import { ArrowUpRight, ChevronLeft, ChevronRight, ChevronsUpDown, Minus, Plus, Search } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { photos, type Photo } from "@/data/photos";
import { getProject, kinds, projectLine, type Kind } from "@/data/projects";
import { FlyingTile, slotPose, type Tile } from "../flying-tiles";
import { useOS } from "../os-provider";
import { AppWindow } from "./window";

const spring = { type: "spring", duration: 0.5, bounce: 0.12 } as const;
const COLUMNS = { min: 3, max: 8, start: 5 };
const SMALL = "(min-width: 1024px) 20vw, 33vw"; // the size of the squares
const SWIPE = 60; // px before letting go counts as the next photo

const slide = {
  from: (by: number) => ({ x: by * 90, opacity: 0 }),
  here: { x: 0, opacity: 1 },
  gone: (by: number) => ({ x: by * -90, opacity: 0 }),
};

/** The library: square pictures by year. One that is opened flies out of its square, and back into it. */
export function Photos() {
  const { t, lang, app, atHome } = useOS();
  const calm = useReducedMotion();
  const [kind, setKind] = useState<Kind | "all">("all");
  const [query, setQuery] = useState("");
  const [columns, setColumns] = useState(COLUMNS.start);
  const [open, setOpen] = useState<string | null>(null);
  const [by, setBy] = useState(1); // which way the last step went

  const q = query.trim().toLowerCase();
  const shown = photos.filter((p) => {
    const project = getProject(p.slug)!;
    return (
      (kind === "all" || project.kind === kind) &&
      `${project.title} ${captionOf(p)} ${project.year}`.toLowerCase().includes(q)
    );
  });
  const years = [...new Set(shown.map((p) => getProject(p.slug)!.year))].sort().reverse();
  const inOrder = years.flatMap((year) => shown.filter((p) => getProject(p.slug)!.year === year));
  const at = inOrder.findIndex((p) => p.src === open);
  const photo = inOrder[at];
  function captionOf(p: Photo) {
    return p.caption?.[lang] ?? projectLine(getProject(p.slug)!, lang);
  }

  const root = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const flyer = useRef<Tile>(null);
  const halt = useRef(() => {});
  useEffect(() => () => halt.current(), []);

  const squareOf = (src: string) => root.current?.querySelector<HTMLElement>(`[data-photo="${src}"]`);
  // While one slides out for the next, both are there.
  const fullOf = (src: string) => root.current?.querySelector<HTMLElement>(`[data-full="${src}"]`);

  /** Flies a copy of the picture from one place to another. `el` stays out of sight until it lands. */
  const fly = (from: DOMRect, to: DOMRect, square: HTMLElement, src: string, large?: string) => {
    const o = layer.current!.getBoundingClientRect();
    const tile = flyer.current!;
    let current = true;
    root.current!.setAttribute("data-flying", "");
    square.setAttribute("data-away", "");
    tile.show(src);
    tile.jump(slotPose(from, o, 0));
    const runs = tile.fly(slotPose(to, o, large ? 8 : 0), spring);
    const done = () => {
      if (!current) return;
      current = false;
      root.current?.removeAttribute("data-flying");
      square.removeAttribute("data-away");
      tile.hide();
    };
    halt.current = () => {
      runs.forEach((run) => run.stop());
      done();
    };
    // It sets off with the small picture and lands once the large one is ready, or has taken too long.
    let ready: Promise<unknown> = Promise.resolve();
    if (large) {
      const img = new window.Image();
      img.src = large;
      ready = Promise.race([
        img.decode().then(
          () => current && tile.show(large),
          () => {},
        ),
        new Promise((r) => setTimeout(r, 1500)),
      ]);
    }
    Promise.all([...runs, ready]).then(done);
  };

  /** Where the picture is right now, even halfway through a flight. */
  const whereabouts = (el: HTMLElement) =>
    (flyer.current?.busy() ? layer.current!.firstElementChild! : el).getBoundingClientRect();

  const show = (p: Photo) => {
    const square = squareOf(p.src);
    if (!square) return;
    const from = whereabouts(square);
    halt.current();
    flushSync(() => setOpen(p.src));
    const full = fullOf(p.src);
    root.current?.querySelector<HTMLElement>("[data-viewer]")?.focus({ preventScroll: true });
    const small = square.querySelector("img")?.currentSrc;
    if (calm || !full || !small) return;
    fly(from, full.getBoundingClientRect(), square, small, full.querySelector<HTMLImageElement>("img:last-child")?.currentSrc || small);
  };

  const close = () => {
    const full = open && fullOf(open);
    const square = open && squareOf(open);
    if (!full || !square) return setOpen(null);
    const from = whereabouts(full);
    halt.current();
    const img = full.querySelector<HTMLImageElement>("img:last-child");
    const src = img?.complete && img.naturalWidth ? img.currentSrc : square.querySelector("img")?.currentSrc;
    // It may have come here from another photo, whose square is out of view.
    const list = square.closest<HTMLElement>("[data-library]")!;
    const view = list.getBoundingClientRect();
    const box = square.getBoundingClientRect();
    if (box.top < view.top) list.scrollTop -= view.top - box.top;
    else if (box.bottom > view.bottom) list.scrollTop += box.bottom - view.bottom;
    flushSync(() => setOpen(null));
    square.focus({ preventScroll: true });
    if (!calm && src) fly(from, square.getBoundingClientRect(), square, src);
  };

  const go = (src: string, step: number) => {
    halt.current();
    setBy(step);
    setOpen(src);
  };
  const move = (step: number) => go(inOrder[(at + step + inOrder.length) % inOrder.length].src, step);

  // The desktop closes the whole app on Escape, so this one has to come first.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") move(-1);
      else if (e.key === "ArrowRight") move(1);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
  });
  const listening = Boolean(photo) && app === "photos" && atHome;
  useEffect(() => {
    if (!listening) return;
    const key = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [listening]);

  const project = photo && getProject(photo.slug)!;
  const arrow =
    "absolute top-1/2 z-1 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-chip/80 backdrop-blur transition-colors hover:bg-chip max-sm:hidden";

  const toolbar = project ? (
    <div className="ml-4 flex min-w-0 flex-1 items-center gap-3">
      <button
        type="button"
        onClick={close}
        aria-label={t.back}
        className="-ml-1 grid size-9 shrink-0 place-items-center rounded-full hover:bg-ink/8"
      >
        <ChevronLeft className="size-5" />
      </button>
      <h2 className="min-w-0 flex-1 text-center leading-tight" aria-live="polite">
        <span className="block truncate text-sm font-semibold">{project.title}</span>
        <span className="block text-xs text-soft tabular-nums">{t.photoAt(at + 1, inOrder.length)}</span>
      </h2>
      <Link
        href={`/${lang}/work/${project.slug}`}
        scroll={false}
        aria-label={t.seeProject}
        className="flex h-9 shrink-0 items-center gap-1 rounded-full px-2 text-sm font-medium text-accent-ink hover:bg-ink/8"
      >
        <span className="max-sm:hidden">{t.seeProject}</span>
        <ArrowUpRight className="size-4" />
      </Link>
    </div>
  ) : (
    <div className="ml-5 flex min-w-0 flex-1 items-center gap-4">
      <h2 className="text-sm font-semibold lg:sr-only">{t.photos}</h2>
      <label className="flex items-center gap-2 text-soft max-lg:hidden">
        <Minus aria-hidden className="size-3.5" />
        <input
          type="range"
          aria-label={t.photoSize}
          min={COLUMNS.min}
          max={COLUMNS.max}
          // To the right is larger, so fewer in a row.
          value={COLUMNS.min + COLUMNS.max - columns}
          onChange={(e) => setColumns(COLUMNS.min + COLUMNS.max - +e.target.value)}
          className="seek w-24"
          style={
            {
              "--done": `${((COLUMNS.max - columns) / (COLUMNS.max - COLUMNS.min)) * 100}%`,
            } as React.CSSProperties
          }
        />
        <Plus aria-hidden className="size-3.5" />
      </label>
      <span className="relative ml-auto flex items-center lg:mx-auto">
        <select
          aria-label={t.photoKind}
          value={kind}
          onChange={(e) => setKind(e.target.value as Kind | "all")}
          className="h-9 appearance-none rounded-lg bg-panel pr-8 pl-3 text-base font-medium shadow-[inset_0_0_0_1px_var(--line)] sm:text-sm lg:h-8"
        >
          <option value="all">{t.allPhotos}</option>
          {kinds.map((k) => (
            <option key={k} value={k}>
              {t.kinds[k]}
            </option>
          ))}
        </select>
        <ChevronsUpDown aria-hidden className="pointer-events-none absolute right-2.5 size-3.5 text-soft" />
      </span>
      <label className="flex h-8 w-40 items-center gap-2 rounded-lg px-2.5 shadow-[inset_0_0_0_1px_var(--line)] focus-within:outline-2 focus-within:outline-accent max-lg:hidden">
        <Search aria-hidden className="size-3.5 shrink-0 text-soft" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search}
          aria-label={t.search}
          className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-soft"
        />
      </label>
    </div>
  );

  return (
    <AppWindow title={t.photos} toolbar={toolbar}>
      <div ref={root} className="group/photos relative min-h-0 flex-1 overflow-hidden border-t border-line">
        <motion.div
          layoutScroll
          data-library
          inert={Boolean(photo)}
          className="absolute inset-0 isolate overflow-y-auto overscroll-contain"
        >
          {years.map((year) => (
            <section key={year} aria-label={year} className="relative pb-[3px]">
              {/* Over the pictures, and pushed out by the next year. */}
              <div className="pointer-events-none absolute inset-0 z-1">
                <h3 className="sticky top-0 bg-linear-to-b from-black/60 to-transparent px-4 pt-3 pb-8 text-2xl font-bold text-white">
                  {year}
                </h3>
              </div>
              <div
                style={{ "--columns": columns } as React.CSSProperties}
                className="grid grid-cols-3 gap-[3px] lg:grid-cols-[repeat(var(--columns),minmax(0,1fr))]"
              >
                {inOrder
                  .filter((p) => getProject(p.slug)!.year === year)
                  .map((p) => (
                    <motion.button
                      key={p.src}
                      layout
                      layoutDependency={`${columns} ${kind} ${q}`}
                      transition={spring}
                      type="button"
                      data-photo={p.src}
                      aria-label={`${getProject(p.slug)!.title}: ${captionOf(p)}`}
                      data-cursor={t.cursor.view}
                      onClick={() => show(p)}
                      className="relative aspect-square overflow-hidden bg-side focus-visible:z-2 focus-visible:-outline-offset-3 data-away:*:invisible"
                    >
                      <Image
                        src={p.src}
                        alt=""
                        fill
                        sizes={SMALL}
                        className="object-cover"
                      />
                    </motion.button>
                  ))}
              </div>
            </section>
          ))}
          {!shown.length && (
            <p role="status" className="py-16 text-center text-soft">
              {t.noResults}
            </p>
          )}
        </motion.div>

        <AnimatePresence>
          {photo && (
            <motion.div
              key="viewer"
              data-viewer
              tabIndex={-1}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, pointerEvents: "none" }}
              transition={{ duration: 0.22 }}
              className="absolute inset-0 flex flex-col bg-panel outline-none"
            >
              <div className="relative min-h-0 flex-1 overflow-hidden">
                <AnimatePresence initial={false} custom={by}>
                  <motion.figure
                    key={photo.src}
                    custom={by}
                    variants={slide}
                    initial="from"
                    animate="here"
                    exit="gone"
                    transition={{ x: spring, opacity: { duration: 0.18 } }}
                    drag="x"
                    dragSnapToOrigin
                    dragElastic={0.7}
                    onDragEnd={(_, { offset }) => {
                      if (Math.abs(offset.x) > SWIPE) move(offset.x < 0 ? 1 : -1);
                    }}
                    className="absolute inset-0 flex flex-col p-4 pb-2 sm:px-18"
                  >
                    <div className="grid min-h-0 flex-1 place-items-center [container-type:size]">
                      <div
                        data-full={photo.src}
                        style={{
                          aspectRatio: photo.w / photo.h,
                          width: `min(100cqw, ${(100 * photo.w) / photo.h}cqh)`,
                        }}
                        className="relative overflow-hidden rounded-lg bg-side shadow-[0_0_0_1px_var(--line)] group-data-flying/photos:invisible"
                      >
                        {/* Already here from the library, for as long as the large one takes. */}
                        <Image src={photo.src} alt="" fill loading="eager" draggable={false} sizes={SMALL} className="object-cover" />
                        <Image
                          src={photo.src}
                          alt={captionOf(photo)}
                          fill
                          loading="eager"
                          draggable={false}
                          sizes={photo.w > photo.h ? "(min-width: 1024px) 55vw, 95vw" : "(min-width: 1024px) 25vw, 80vw"}
                          className="object-cover"
                        />
                      </div>
                    </div>
                    <figcaption className="pt-2.5 text-center text-sm text-balance text-soft">{captionOf(photo)}</figcaption>
                  </motion.figure>
                </AnimatePresence>
                <button type="button" aria-label={t.prev} onClick={() => move(-1)} className={`${arrow} left-3`}>
                  <ChevronLeft className="size-5" />
                </button>
                <button type="button" aria-label={t.next} onClick={() => move(1)} className={`${arrow} right-3`}>
                  <ChevronRight className="size-5" />
                </button>
              </div>
              <Strip photos={inOrder} at={at} onPick={(i) => i !== at && go(inOrder[i].src, i > at ? 1 : -1)} name={captionOf} />
            </motion.div>
          )}
        </AnimatePresence>
        <span ref={layer} aria-hidden className="pointer-events-none absolute inset-0 z-2 overflow-hidden">
          <FlyingTile ref={flyer} />
        </span>
      </div>
    </AppWindow>
  );
}

/** All of them in a row at the bottom, the one on show in the middle. */
function Strip({
  photos,
  at,
  onPick,
  name,
}: {
  photos: Photo[];
  at: number;
  onPick: (i: number) => void;
  name: (p: Photo) => string;
}) {
  const row = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  const settled = useRef(false);
  useEffect(() => {
    const el = row.current;
    const thumb = el?.children[at] as HTMLElement | undefined;
    if (!el || !thumb) return;
    const left = thumb.offsetLeft + thumb.offsetWidth / 2 - el.clientWidth / 2;
    el.scrollTo({ left, behavior: settled.current && !calm ? "smooth" : "instant" });
    settled.current = true;
  }, [at, calm]);
  return (
    <div ref={row} className="relative flex shrink-0 gap-[3px] overflow-x-auto px-[50%] py-2.5 [scrollbar-width:none]">
      {photos.map((p, i) => (
        <button
          key={p.src}
          type="button"
          tabIndex={-1} // the arrow keys do the same
          aria-label={name(p)}
          aria-current={i === at}
          onClick={() => onPick(i)}
          className="relative h-10 w-8 shrink-0 overflow-hidden rounded-[3px] opacity-55 transition-[opacity,margin] duration-300 hover:opacity-100 aria-current:mx-1.5 aria-current:opacity-100"
        >
          <Image src={p.src} alt="" fill sizes="80px" className="object-cover" />
        </button>
      ))}
    </div>
  );
}
