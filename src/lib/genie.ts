import { animate } from "motion/react";

export type GenieDirection = "minimize" | "restore";

const SLICES = 14;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeInCubic = (t: number) => t * t * t;
const easeInQuad = (t: number) => t * t;

export function clearGenieStyles(el: HTMLElement) {
  el.style.transform = "";
  el.style.transformOrigin = "";
  el.style.clipPath = "";
  el.style.opacity = "";
  el.style.willChange = "";
}

function renderFrame(el: HTMLElement, w: DOMRect, d: DOMRect, p: number) {
  const dCenterX = d.left + d.width / 2;
  const dCenterY = d.top + d.height / 2;
  const mouthW = Math.min(d.width * 0.56, w.width * 0.24);

  const pinch = easeInOutCubic(clamp(p / 0.44, 0, 1));
  const slide = easeInQuad(clamp((p - 0.14) / 0.86, 0, 1));
  const topPinch = easeInCubic(clamp((p - 0.46) / 0.54, 0, 1));

  const dx = dCenterX - (w.left + w.width / 2);
  const dockY = dCenterY - w.top;

  const sx = lerp(1, 0.3, slide);
  const sy = lerp(1, 0.62, slide);
  const txShift = (w.width * (1 - sx)) / 2 + dx * slide * 0.85;
  const ty = slide * dockY;

  // Map the exact screen-space target into the element's transformed local space.
  const localDockX = (dCenterX - w.left - txShift) / sx;
  const localDockY = (dCenterY - w.top - ty) / sy;
  const localMouth = mouthW / sx;
  const visBottom = clamp(lerp(w.height, Math.min(w.height, localDockY), pinch), 0, w.height);

  const botL = lerp(0, localDockX - localMouth / 2, pinch);
  const botR = lerp(w.width, localDockX + localMouth / 2, pinch);
  const topL = lerp(0, localDockX - localMouth / 2, topPinch);
  const topR = lerp(w.width, localDockX + localMouth / 2, topPinch);

  const left: string[] = [];
  const right: string[] = [];
  for (let k = 0; k <= SLICES; k++) {
    const t = k / SLICES;
    const ly = t * visBottom;
    const s = 0.5 - 0.5 * Math.cos(Math.PI * t);
    left.push(`${lerp(topL, botL, s).toFixed(1)}px ${ly.toFixed(1)}px`);
    right.push(`${lerp(topR, botR, s).toFixed(1)}px ${ly.toFixed(1)}px`);
  }
  right.reverse();

  el.style.transformOrigin = "0 0";
  el.style.transform = `translate3d(${txShift.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
  el.style.clipPath = `polygon(${left.join(",")},${right.join(",")})`;
  el.style.opacity = String(1 - clamp((p - 0.82) / 0.18, 0, 1));
}

/**
 * Runs a 2-phase cosine S-curve Genie animation between `el` and the element matched by
 * `targetSelector` (typically `[data-dock-id="<id>"]` or `[data-map-widget]`).
 */
export function animateGenie(
  el: HTMLElement,
  targetSelector: string,
  direction: GenieDirection,
  { calm = false, onComplete }: { calm?: boolean; onComplete?: () => void } = {},
) {
  let cancelled = false;
  const done = () => {
    if (cancelled) return;
    if (direction === "restore") clearGenieStyles(el);
    else {
      el.style.opacity = "0";
      el.style.willChange = "";
    }
    onComplete?.();
  };

  if (calm) {
    clearGenieStyles(el);
    const controls = animate(el, { opacity: direction === "minimize" ? [1, 0] : [0, 1] }, { duration: 0.16 });
    controls.then(done);
    return () => {
      cancelled = true;
      controls.stop();
    };
  }

  const target = document.querySelector<HTMLElement>(targetSelector);
  const prevTransform = el.style.transform;
  const prevClip = el.style.clipPath;
  el.style.transform = "none";
  el.style.clipPath = "none";
  const w = el.getBoundingClientRect();
  el.style.transform = prevTransform;
  el.style.clipPath = prevClip;

  const d =
    target?.getBoundingClientRect() ??
    new DOMRect(w.left + w.width / 2 - 24, w.bottom + 40, 48, 48);

  el.style.willChange = "transform, clip-path, opacity";
  const from = direction === "minimize" ? 0 : 1;
  const to = direction === "minimize" ? 1 : 0;
  renderFrame(el, w, d, from);

  const controls = animate(from, to, {
    duration: direction === "minimize" ? 0.46 : 0.44,
    ease: direction === "minimize" ? [0.28, 0.05, 0.22, 1] : [0.22, 1, 0.36, 1],
    onUpdate: (p) => {
      if (!cancelled) renderFrame(el, w, d, p);
    },
  });
  controls.then(done);

  return () => {
    cancelled = true;
    controls.stop();
  };
}
