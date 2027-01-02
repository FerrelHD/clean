import { animate, useReducedMotionConfig } from "motion/react";
import { useLayoutEffect, useRef, type RefObject } from "react";

/** Horizontal strips the window is cut into. Each is a trapezoid, so few of them still make a smooth curve. */
const STRIPS = 18;
const SECONDS = 0.6;
/** How far outside the window its shadow is still drawn. */
const BLEED = 70;

type Rect = { x: number; y: number; w: number; h: number };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

const rectOf = (el: Element): Rect => {
  const { x, y, width: w, height: h } = el.getBoundingClientRect();
  return { x, y, w, h };
};

/** The matrix that turns a `w` by `h` box into a trapezoid with a level top and bottom. */
function trapezoid(w: number, h: number, top: { x: number; w: number; y: number }, bottom: typeof top) {
  const k = top.w / bottom.w;
  const g = (k - 1) / h;
  const b = (bottom.x * k - top.x) / h;
  const e = (bottom.y * k - top.y) / h;
  return `matrix3d(${top.w / w},0,0,0,${b},${e},0,${g},0,0,1,0,${top.x},${top.y},0,1)`;
}

/**
 * Where a row of the window is at `p`, from 0 (open) to 1 (in the dock). First the bottom reaches for
 * the icon and the sides curve towards it, then the rest slides down between those curves.
 */
function row(win: Rect, icon: Rect, v: number, p: number) {
  const pinch = smooth(clamp(p / 0.5));
  const slide = smooth(clamp((p - 0.18) / 0.82));
  const end = icon.y + icon.h / 2;
  const y = mix(mix(win.y, end, slide), mix(win.y + win.h, end, pinch), v);
  const pull = smooth(clamp((y - win.y) / (end - win.y))) * pinch;
  const mouth = icon.w * 0.8;
  return {
    x: mix(win.x, icon.x + (icon.w - mouth) / 2, pull),
    w: mix(win.w, mouth, pull),
    y,
  };
}

/** Copies of the window, one per strip, laid exactly over it. */
function cutStrips(el: HTMLElement, win: Rect) {
  const h = win.h / STRIPS;
  const all = [...el.querySelectorAll<HTMLElement>("*")];
  const boxes = new Map(all.map((e) => [e, { ...rectOf(e), inline: getComputedStyle(e).display === "inline" }]));
  const scrolled: { copy: Element; top: number; left: number }[] = [];

  /** Copies what shows between `top` and `bottom`. The rest only keeps its place, or this takes far too long. */
  const copyPart = (from: HTMLElement, top: number, bottom: number) => {
    const copy = from.cloneNode(false) as HTMLElement;
    for (const child of from.childNodes) {
      const box = boxes.get(child as HTMLElement);
      if (!(child instanceof HTMLElement) || !box) copy.append(child.cloneNode(true));
      else if (box.inline || (box.y + box.h >= top && box.y <= bottom)) copy.append(copyPart(child, top, bottom));
      else {
        const blank = child.cloneNode(false) as HTMLElement;
        blank.style.cssText += `;box-sizing:border-box;width:${box.w}px;height:${box.h}px;min-height:0;flex:none;visibility:hidden`;
        copy.append(blank);
      }
    }
    // A copy starts out unscrolled, and without what was typed.
    if (from.scrollTop || from.scrollLeft) scrolled.push({ copy, top: from.scrollTop, left: from.scrollLeft });
    if (from instanceof HTMLTextAreaElement) (copy as HTMLTextAreaElement).value = from.value;
    return copy;
  };

  const layer = document.createElement("div");
  layer.className = "genie";
  layer.inert = true;
  layer.ariaHidden = "true";
  const strips = Array.from({ length: STRIPS }, (_, i) => {
    const strip = document.createElement("div");
    const copy = copyPart(el, win.y + i * h - 8, win.y + (i + 1) * h + 8);
    copy.style.cssText = `position:absolute;inset:auto;left:0;top:${-i * h}px;width:${win.w}px;height:${win.h}px`;
    // One pixel over the next strip, so no seam shows between them.
    const top = i ? 0 : -BLEED;
    const bottom = i < STRIPS - 1 ? -1 : -BLEED;
    strip.style.cssText = `width:${win.w}px;height:${h}px;clip-path:inset(${top}px ${-BLEED}px ${bottom}px)`;
    strip.append(copy);
    layer.append(strip);
    return strip;
  });
  el.parentElement!.append(layer);
  scrolled.forEach(({ copy, top, left }) => copy.scrollTo({ top, left, behavior: "instant" }));
  const at = layer.getBoundingClientRect();
  return { layer, strips, h, dx: win.x - at.x, dy: win.y - at.y };
}

/**
 * Minimizes a window into `target` and brings it back, whenever `minimized` changes. Turning around
 * halfway carries on from there. `morph` moves the window as one piece, for what can't be copied,
 * such as a WebGL canvas. That one also starts out from its target and takes its place, so it looks
 * as if the target itself grows. What should keep its size meanwhile can use `--unscale`, and what
 * should stay in the corner `--cut-x` and `--cut-y`. `--shut` goes from 0 in the window to 1 on the
 * target, and `data-morphing` is there as long as it moves.
 */
export function useGenie(
  ref: RefObject<HTMLElement | null>,
  { target, minimized, instant, morph = false }: { target: string; minimized: boolean; instant: boolean; morph?: boolean },
) {
  const calm = Boolean(useReducedMotionConfig());
  const progress = useRef(morph ? 1 : 0);

  useLayoutEffect(() => {
    const el = ref.current!;
    const to = minimized ? 1 : 0;
    const settle = () => {
      progress.current = to;
      el.style.visibility = minimized ? "hidden" : "";
      el.style.transform = el.style.clipPath = el.style.opacity = "";
      for (const name of ["--unscale", "--cut-x", "--cut-y", "--shut"]) el.style.removeProperty(name);
      delete el.dataset.morphing;
      if (morph && icon) icon.style.opacity = minimized ? "" : "0";
    };
    const icon = document.querySelector<HTMLElement>(target);
    if (progress.current === to || calm || instant || !icon) return settle();

    el.style.transform = el.style.clipPath = "";
    const win = rectOf(el);
    const end = rectOf(icon);
    const from = progress.current;
    let draw: (p: number) => void;
    let clear = () => {};

    // A window much taller than the screen, as Work is on phones, would only show a few huge strips.
    if (morph || win.h > innerHeight * 1.2) {
      el.style.transformOrigin = "50% 50%";
      el.style.visibility = "";
      // What the widget shows lies over the window, in its corner and at its own size. It comes up
      // while the window still shrinks, so what arrives is the widget and not an empty card. A copy
      // of the map would be blank, but the window shows a map itself.
      const face = morph && icon.matches("[data-widget]") ? (icon.cloneNode(true) as HTMLElement) : null;
      if (face) {
        delete face.dataset.widget;
        face.inert = true;
        face.ariaHidden = "true";
        face.style.cssText = `position:absolute;inset:0 auto auto 0;width:${end.w}px;height:${end.h}px;transform-origin:0 0;box-shadow:none`;
        el.append(face);
        clear = () => face.remove();
      }
      if (morph) {
        el.dataset.morphing = "";
        el.style.opacity = "1";
        icon.style.opacity = "0";
      }
      draw = (p) => {
        // Back in its place it doesn't go past it, but is squeezed by a hair and springs back. That
        // way it gives as much on every screen, however far it came.
        const t = morph ? Math.min(p, 1) : smooth(p);
        const squeeze = morph ? 1 - Math.max(p - 1, 0) * 1.2 : 1;
        const w = mix(win.w, end.w, t);
        const h = mix(win.h, end.h, t);
        const s = Math.max(w / win.w, h / win.h);
        const x = (end.x + end.w / 2 - win.x - win.w / 2) * t;
        const y = (end.y + end.h / 2 - win.y - win.h / 2) * t;
        // Cut down to that shape around the middle, which is where the pin on the map is.
        const cutX = (win.w - w / s) / 2;
        const cutY = (win.h - h / s) / 2;
        el.style.transform = `translate(${x}px, ${y}px) scale(${s * squeeze})`;
        el.style.clipPath = `inset(${cutY}px ${cutX}px round ${24 / s}px)`;
        if (!morph) {
          el.style.opacity = String(1 - clamp((p - 0.8) / 0.2));
          return;
        }
        if (face) {
          face.style.transform = `translate(${cutX}px, ${cutY}px) scale(${1 / s})`;
          face.style.opacity = String(smooth(clamp((t - 0.5) / 0.3)));
        }
        el.style.setProperty("--unscale", String(1 / s));
        el.style.setProperty("--cut-x", `${cutX}px`);
        el.style.setProperty("--cut-y", `${cutY}px`);
        el.style.setProperty("--shut", String(t));
      };
    } else {
      const { layer, strips, h, dx, dy } = cutStrips(el, win);
      const local = { ...win, x: dx, y: dy };
      const icon = { ...end, x: end.x - win.x + dx, y: end.y - win.y + dy };
      el.style.visibility = "hidden";
      draw = (p) => {
        const rows = Array.from({ length: STRIPS + 1 }, (_, i) => row(local, icon, i / STRIPS, p));
        strips.forEach((strip, i) => (strip.style.transform = trapezoid(win.w, h, rows[i], rows[i + 1])));
        layer.style.opacity = String(1 - clamp((p - 0.94) / 0.06));
      };
      clear = () => layer.remove();
    }

    draw(from);
    let stop = () => {};
    const start = () => {
      const runs: { stop: () => void }[] = [];
      stop = () => runs.forEach((run) => run.stop());
      const finish = () => {
        stop();
        settle();
        clear();
      };
      // The widget comes back below the window, which brings its shadow in softly. Then the window
      // dissolves. It doesn't wait for the last of the spring, or both would stand still before that.
      let landed = false;
      const land = () => {
        landed = true;
        const fade = animate(0, 1, {
          duration: 0.3,
          onUpdate: (o) => {
            icon.style.opacity = String(Math.min(1, o * 2));
            el.style.opacity = String(Math.min(1, 2 - o * 2));
          },
          onComplete: finish,
        });
        runs.push(fade);
      };
      runs.push(
        animate(from, to, {
          ...(morph
            ? { type: "spring", ...(minimized ? { visualDuration: 0.48, bounce: 0.12 } : { visualDuration: SECONDS, bounce: 0.2 }) }
            : // The easing is in how each row moves.
              { duration: SECONDS * Math.max(0.35, Math.abs(to - from)), ease: "linear" }),
          onUpdate: (p) => {
            progress.current = p;
            draw(p);
            if (morph && minimized && !landed && p > 0.995) land();
          },
          onComplete: () => {
            if (!landed) finish();
          },
        }),
      );
    };
    // The first picture of the strips is the slow one. The clock only starts once it is up.
    let frame = requestAnimationFrame(() => (frame = requestAnimationFrame(start)));
    return () => {
      cancelAnimationFrame(frame);
      stop();
      clear();
    };
  }, [ref, target, minimized, instant, morph, calm]);

  // A window that closes without minimizing first has to give the place back.
  useLayoutEffect(() => {
    if (!morph) return;
    return () => {
      document.querySelector<HTMLElement>(target)?.style.removeProperty("opacity");
    };
  }, [morph, target]);
}
