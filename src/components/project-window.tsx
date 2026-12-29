"use client";

import { Folder, X } from "lucide-react";
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { beatSize, bootLeft, STAGE_BEATS } from "@/lib/timeline";
import { useBox, useSkipped } from "@/lib/use-box";
import { FlyingTile, readWindow, slotPose, waitFor, type Tile } from "./flying-tiles";
import { TrafficLights } from "./icons";
import { scrollToPlace, useOS } from "./os-provider";

type Picture = { slug: string; src: string; at: DOMRect };
/** What a project window leaves behind as it closes. */
type Parting = { slug: string; frame: DOMRect; picture?: Picture; next?: Picture };

// The window belongs to a page, which is gone the moment the address changes. So closing is
// played by ProjectGhost, which lives on with the desktop and picks up from here.
let parting: Parting | null = null;
let opened = 0;
let ghost: { play: (from: Parting) => void; stop: () => void } | null = null;

const spring = { type: "spring", duration: 0.58, bounce: 0.14 } as const;

/** The desktop's window, if it is on screen to grow out of or shrink into. */
function deskWindow() {
  const win = document.querySelector("[data-slot=window]");
  const at = win?.getBoundingClientRect();
  if (!win || !at || +getComputedStyle(win).opacity < 0.5 || at.bottom < 80 || at.top > innerHeight) return null;
  return at;
}

function readParting(root: HTMLElement, slug: string): Parting {
  const frame = root.getBoundingClientRect();
  const picture = root.querySelector("[data-picture]");
  const media = picture?.querySelector<HTMLImageElement | HTMLVideoElement>("img, video");
  const at = picture?.getBoundingClientRect();
  const next = root.querySelector<HTMLElement>("[data-next]");
  const thumb = next?.querySelector("img");
  return {
    slug,
    frame,
    // Scrolled past, the picture stays behind.
    picture:
      media && at && at.bottom > frame.top + 100
        ? { slug, at, src: media instanceof HTMLVideoElement ? media.poster : media.currentSrc }
        : undefined,
    next: next && thumb ? { slug: next.dataset.next!, at: thumb.getBoundingClientRect(), src: thumb.currentSrc } : undefined,
  };
}

/**
 * A project opens as a window over the desktop but keeps its own URL. The desktop's window
 * grows into it while the project's picture flies from its place there to the top of the page.
 */
export function ProjectWindow({ slug, title, children }: { slug: string; title: string; children: React.ReactNode }) {
  const { t, lang } = useOS();
  const router = useRouter();
  const calm = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const tile = useRef<Tile>(null);
  const replaced = useRef<Parting | null>(null);
  const close = useCallback(() => router.push(`/${lang}`, { scroll: false }), [router, lang]);

  // How far the window still is from its full size, from 1 to 0, and the gaps it starts with.
  const small = useMotionValue(0);
  const gaps = useRef({ top: 0, right: 0, bottom: 0, left: 0 });
  const top = useTransform(small, (s) => gaps.current.top * s);
  const right = useTransform(small, (s) => gaps.current.right * s);
  const bottom = useTransform(small, (s) => gaps.current.bottom * s);
  const left = useTransform(small, (s) => gaps.current.left * s);
  const clipPath = useMotionTemplate`inset(${top}px ${right}px ${bottom}px ${left}px round 24px)`;
  // Without a window to grow out of, it rises into view.
  const low = useMotionValue(0);
  const y = useTransform(low, (l) => l * 40);
  const opacity = useTransform(low, (l) => 1 - l);

  // Opened straight from a link: put the desktop, not the lock screen, behind the window.
  useLayoutEffect(() => {
    if (window.scrollY < (STAGE_BEATS - 0.1) * beatSize()) scrollToPlace("work", false);
  }, []);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    // The window this one replaces, if any. React mounts twice in development, and the second
    // time it would find itself.
    if (parting?.slug !== slug) replaced.current = parting;
    const before = replaced.current;
    parting = null;
    opened++;
    ghost?.stop();
    document.documentElement.dataset.project = slug;

    const runs: { stop: () => void }[] = [];
    let current = true;
    const picture = el.querySelector<HTMLElement>("[data-picture]");
    const media = picture?.querySelector<HTMLImageElement | HTMLVideoElement>("img, video");
    const video = media instanceof HTMLVideoElement ? media : null;
    const settle = (seconds?: number) => {
      el.removeAttribute("data-opening");
      el.removeAttribute("data-words");
      tile.current?.hide(seconds);
      video?.play().catch(() => {}); // some browsers save power by not playing on their own
    };
    small.jump(0);
    low.jump(0);
    settle();

    if (!calm && picture && !bootLeft()) {
      const o = el.getBoundingClientRect();
      const desk = before ? null : deskWindow();
      const slot = desk && readWindow(el).slots.find((s) => s.item.dataset.project === slug);
      const thumb = before?.next?.slug === slug ? before.next : null;
      const start = slot ? { ...slot.pose, src: slot.src } : thumb && { ...slotPose(thumb.at, o), src: thumb.src };

      if (desk) {
        gaps.current = {
          top: Math.max(0, desk.top - o.top),
          right: Math.max(0, o.right - desk.right),
          bottom: Math.max(0, o.bottom - desk.bottom),
          left: Math.max(0, desk.left - o.left),
        };
        small.jump(1);
        runs.push(animate(small, 0, spring));
      } else if (!before) {
        low.jump(1);
        runs.push(animate(low, 0, spring));
      }

      el.setAttribute("data-words", "wait");
      const words = setTimeout(() => el.removeAttribute("data-words"), 200);
      runs.push({ stop: () => clearTimeout(words) });

      const flyer = tile.current;
      if (start && flyer) {
        el.setAttribute("data-opening", "");
        video?.pause(); // it starts once it can be seen
        const { src, ...pose } = start;
        flyer.show(src);
        flyer.jump(pose);
        const to = slotPose(picture.getBoundingClientRect(), o, parseFloat(getComputedStyle(picture).borderRadius));
        const flight = flyer.fly(to, spring);
        runs.push(...flight);
        // It sets off with the small picture it had, and lands once the large one is ready.
        const large = new Image();
        large.src = (video ? video.poster : (media as HTMLImageElement | null)?.currentSrc) || src;
        const ready = large.decode().then(
          () => current && flyer.show(large.src),
          () => {},
        );
        const patience = new Promise((done) => setTimeout(done, 1500));
        Promise.all([...flight, Promise.race([ready, patience])]).then(() => current && settle(video ? 0.3 : 0));
      }
    }

    return () => {
      current = false;
      runs.forEach((run) => run.stop());
      opened--;
      delete document.documentElement.dataset.project;
      parting = readParting(el, slug);
      // Another project may be taking its place right now.
      queueMicrotask(() => {
        if (opened || !parting) return;
        ghost?.play(parting);
        document.querySelector<HTMLElement>(`[data-project="${parting.slug}"] a`)?.focus({ preventScroll: true });
        parting = null;
      });
    };
  }, [slug, calm, small, low]);

  useEffect(() => {
    const html = document.documentElement;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    html.style.overflow = "hidden";
    body.current?.focus({ preventScroll: true });
    window.addEventListener("keydown", key);
    return () => {
      html.style.overflow = "";
      window.removeEventListener("keydown", key);
    };
  }, [close]);

  return (
    <motion.article
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{ y, opacity }}
      className="project-window fixed inset-x-2 top-17 bottom-2 z-60 sm:inset-x-3 sm:bottom-3"
    >
      <motion.div
        style={{ top, right, bottom, left }}
        className="absolute rounded-3xl bg-panel shadow-window"
      />
      <motion.div style={{ clipPath }} className="absolute inset-0 flex flex-col overflow-hidden rounded-3xl">
        <motion.header
          style={{ x: left, y: top }}
          className="relative z-1 flex h-14 shrink-0 items-center gap-4 border-b border-line bg-panel px-5"
        >
          <TrafficLights onClose={close} label={t.close} />
          <button
            type="button"
            onClick={close}
            className="flex h-10 items-center gap-2 text-sm font-semibold hover:text-accent-ink"
          >
            <Folder className="size-4" /> {t.folder}
          </button>
          <span className="flex min-w-0 items-center rounded-full bg-chip pl-4 text-sm font-medium">
            <span className="truncate">{title}</span>
            <button
              type="button"
              aria-label={t.close}
              onClick={close}
              className="tab-close relative isolate grid size-9 place-items-center rounded-full"
            >
              <X className="size-3.5" />
            </button>
          </span>
        </motion.header>
        <div ref={body} tabIndex={-1} className="flex-1 overflow-y-auto overscroll-contain outline-none">
          {children}
        </div>
      </motion.div>
      <span aria-hidden className="pointer-events-none absolute inset-0">
        <FlyingTile ref={tile} />
      </span>
    </motion.article>
  );
}

/** Plays a project window closing: back to the size of the desktop's, its picture back in the list. */
export function ProjectGhost() {
  const layer = useRef<HTMLDivElement>(null);
  const tile = useRef<Tile>(null);
  const calm = useReducedMotion();
  const box = useBox();
  const opacity = useMotionValue(0);
  const visibility = useSkipped(opacity);

  useEffect(() => {
    let halt = () => {};
    const stop = () => {
      halt();
      halt = () => {};
      opacity.jump(0);
      tile.current?.hide();
    };
    const play = ({ slug, frame, picture }: Parting) => {
      stop();
      const root = layer.current;
      if (!root || calm) return;
      const { x, y, width: w, height: h } = frame;
      box.jump({ x, y, w, h, r: 24, turn: 0 });
      opacity.jump(1);
      const desk = deskWindow();
      if (!desk) {
        const run = animate(opacity, 0, { duration: 0.2 });
        halt = () => run.stop();
        return;
      }
      const runs = [
        ...box.fly({ x: desk.x, y: desk.y, w: desk.width, h: desk.height, r: 24, turn: 0 }, { ...spring, bounce: 0.08 }),
        animate(opacity, 0, { duration: 0.24, delay: 0.16 }),
      ];
      let current = true;
      let words: ReturnType<typeof setTimeout>;
      const slot = readWindow(root).slots.find((s) => s.item.dataset.project === slug);
      const flyer = tile.current;
      if (slot && picture && flyer) {
        waitFor(slot, "all");
        words = setTimeout(() => waitFor(slot, "picture"), 300);
        flyer.show(picture.src);
        flyer.jump(slotPose(picture.at, root.getBoundingClientRect(), 24));
        const flight = flyer.fly(slot.pose, { ...spring, bounce: 0.1 });
        runs.push(...flight);
        Promise.all(flight).then(() => {
          if (!current) return;
          waitFor(slot, null);
          flyer.hide();
        });
      }
      halt = () => {
        current = false;
        clearTimeout(words);
        if (slot) waitFor(slot, null);
        runs.forEach((run) => run.stop());
      };
    };
    ghost = { play, stop };
    return () => {
      stop();
      ghost = null;
    };
  }, [box, opacity, calm]);

  return (
    <div ref={layer} aria-hidden className="pointer-events-none fixed inset-0 z-60">
      <motion.div
        style={{ ...box.style, opacity, visibility }}
        className="absolute top-0 left-0 bg-panel shadow-window"
      />
      <FlyingTile ref={tile} />
    </div>
  );
}
