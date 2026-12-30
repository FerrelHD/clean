import { animate, motion, useMotionValue, useTransform, type MotionValue, type ValueAnimationTransition } from "motion/react";
import { useImperativeHandle, useRef } from "react";
import { projects } from "@/data/projects";
import { flightsOf } from "./folder";
import { useBox, useSkipped, type Box } from "@/lib/use-box";

/** A picture's place and look. `edge` is its white border, `top` and `cut` what the window hides above and below. */
type Pose = Box & { opacity: number; edge: number; top: number; cut: number };
type Run = ReturnType<typeof animate>;

export type Tile = {
  /** Whether it is the one showing the picture right now. */
  busy: () => boolean;
  jump: (to: Pose) => void;
  /** Makes what `drift` has added part of its own place, before that starts over. */
  settle: () => void;
  fly: (to: Pose, spring: ValueAnimationTransition<number>, fade?: ValueAnimationTransition<number>) => Run[];
  show: (src: string) => void;
  /** Lets go at once, or dissolves into what is underneath over `seconds`. */
  hide: (seconds?: number) => void;
};

/** One for each project, as a tall window can show them all. */
export const TILES = projects.length;
const RADIUS = { card: 12, slot: 16 };

/**
 * One project picture on its way between the folder, the window and the closing chat. `drift` is how
 * far the page has scrolled under it since it set off.
 */
export function FlyingTile({ ref, drift }: { ref: React.Ref<Tile>; drift?: MotionValue<number> }) {
  const box = useBox();
  const y = useTransform(() => box.style.y.get() + (drift?.get() ?? 0));
  const opacity = useMotionValue(0);
  const edge = useMotionValue(0);
  // 1 while it is a loose card, 0 lying flat in the window. It lands looking like the picture there,
  // which has only a hairline around it, or its shadow would vanish at once as that takes over.
  const lift = useMotionValue(0);
  const boxShadow = useTransform(
    lift,
    (l) =>
      `0 0 0 1px var(--line), 0 20px 25px -5px rgb(0 0 0 / ${0.1 * l}), 0 8px 10px -6px rgb(0 0 0 / ${0.1 * l})`,
  );
  const top = useMotionValue(0);
  const cut = useMotionValue(0);
  const visibility = useSkipped(opacity);
  // Room around it for the shadow, except where the window ends.
  const clipPath = useTransform([top, cut], ([t, c]: number[]) =>
    t > 0 || c > 0 ? `inset(${t > 0 ? t : -40}px -40px ${c > 0 ? c : -40}px -40px)` : "none",
  );
  const img = useRef<HTMLImageElement>(null);
  useImperativeHandle(
    ref,
    () => ({
      busy: () => opacity.get() > 0,
      jump: (to) => {
        box.jump(to);
        opacity.jump(to.opacity);
        edge.jump(to.edge);
        lift.jump(to.edge ? 1 : 0);
        top.jump(to.top);
        cut.jump(to.cut);
      },
      settle: () => box.style.y.jump(y.get()),
      fly: (to, spring, fade = { duration: 0.12 }) => [
        ...box.fly(to, spring),
        animate(edge, to.edge, { duration: 0.25, delay: spring.delay }),
        animate(lift, to.edge ? 1 : 0, { duration: 0.35, delay: (spring.delay ?? 0) + 0.1, ease: "easeOut" }),
        animate(top, to.top, spring),
        animate(cut, to.cut, spring),
        animate(opacity, to.opacity, fade),
      ],
      show: (src) => {
        if (img.current && src && img.current.src !== src) img.current.src = src;
      },
      hide: (seconds) => {
        if (seconds) animate(opacity, 0, { duration: seconds });
        else opacity.jump(0);
      },
    }),
    [box, y, opacity, edge, lift, top, cut],
  );
  return (
    <motion.span
      style={{ ...box.style, y, opacity, visibility, clipPath, borderWidth: edge, boxShadow }}
      className="absolute top-0 left-0 block overflow-hidden border-solid border-white bg-side"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a copy of an image already on the page */}
      <img ref={img} alt="" decoding="sync" className="size-full object-cover" />
    </motion.span>
  );
}

/**
 * The same for phones, between shapes twice as wide as they are high. It is laid out once, at the
 * largest size of the flight, and then only moved, scaled and faded, which the graphics card does alone.
 */
export function LightTile({ ref, drift }: { ref: React.Ref<Tile>; drift: MotionValue<number> }) {
  const at = useBox();
  const { x: left, y: top, width: w, height: h, rotate, borderRadius: r } = at.style;
  const full = useMotionValue(1); // the width it is laid out at
  const x = useTransform(() => left.get() + (w.get() - full.get()) / 2);
  const y = useTransform(() => top.get() + drift.get() + (h.get() - full.get() / 2) / 2);
  const height = useTransform(full, (f) => f / 2);
  const scale = useTransform(() => w.get() / full.get());
  const radius = useTransform(() => r.get() / scale.get());
  const opacity = useMotionValue(0);
  const visibility = useSkipped(opacity);
  const lift = useMotionValue(0); // the white border and the shadow of a loose card
  // Drawn once for each flight, so that they have the size of the real card's as it sets off.
  const loose = useMotionValue("none");
  const img = useRef<HTMLImageElement>(null);
  useImperativeHandle(
    ref,
    () => ({
      busy: () => opacity.get() > 0,
      jump: (to) => {
        at.jump(to);
        full.jump(to.w);
        opacity.jump(to.opacity);
        lift.jump(to.edge ? 1 : 0);
      },
      settle: () => top.jump(top.get() + drift.get()),
      fly: (to, spring, fade = { duration: 0.12 }) => {
        full.jump(Math.max(w.get(), to.w));
        const px = full.get() / Math.min(w.get(), to.w);
        loose.jump(`inset 0 0 0 ${4 * px}px #fff, 0 ${10 * px}px ${20 * px}px ${-6 * px}px rgb(0 0 0 / 0.2)`);
        return [
          ...at.fly(to, spring),
          animate(lift, to.edge ? 1 : 0, { duration: 0.3, delay: spring.delay }),
          animate(opacity, to.opacity, fade),
        ];
      },
      show: (src) => {
        if (img.current && src && img.current.src !== src) img.current.src = src;
      },
      hide: (seconds) => {
        if (seconds) animate(opacity, 0, { duration: seconds });
        else opacity.jump(0);
      },
    }),
    [at, top, w, drift, full, opacity, lift, loose],
  );
  return (
    <motion.span
      style={{ x, y, width: full, height, scale, rotate, opacity, visibility, borderRadius: radius }}
      className="absolute top-0 left-0 block will-change-transform"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a copy of an image already on the page */}
      <img ref={img} alt="" decoding="sync" className="size-full rounded-[inherit] object-cover" />
      <motion.span style={{ opacity: lift, boxShadow: loose }} className="absolute inset-0 rounded-[inherit] will-change-[opacity]" />
    </motion.span>
  );
}

/** A picture lying flat at `at`, seen from the top left corner of `o`. */
export const slotPose = (at: DOMRect, o: DOMRect, r = RADIUS.slot): Pose => ({
  x: at.x - o.x,
  y: at.y - o.y,
  w: at.width,
  h: at.height,
  r,
  turn: 0,
  opacity: 1,
  edge: 0,
  top: 0,
  cut: 0,
});

export type Slot = { item: HTMLElement; slug: string; src: string; pose: Pose };

/** What a project in the window leaves out while its picture is on its way there. */
export function waitFor(slot: Slot, what: "all" | "picture" | null) {
  if (what) slot.item.setAttribute("data-waiting", what);
  else slot.item.removeAttribute("data-waiting");
}

/** The project pictures that can be seen in the open window, and its middle. */
export function readWindow(layer: HTMLElement) {
  const win = document.querySelector<HTMLElement>("[data-slot=window]");
  const o = layer.getBoundingClientRect();
  const frame = win?.getBoundingClientRect() ?? o;
  // The list scrolls below the search field, so that is where its pictures are cut off.
  const top = win?.querySelector("[data-list]")?.getBoundingClientRect().top ?? frame.top;
  // Another app may be in front of the projects, which are inert then.
  const items = [...(win?.querySelectorAll<HTMLElement>("[data-project]") ?? [])].filter((item) => !item.closest("[inert]"));
  const slots = items.flatMap((item): Slot[] => {
    const img = item.querySelector("img");
    const at = img?.parentElement?.getBoundingClientRect();
    if (!img || !at || at.bottom < top + 4 || at.top > frame.bottom || !img.currentSrc) return [];
    const pose = { ...slotPose(at, o), top: Math.max(0, top - at.top), cut: Math.max(0, at.bottom - frame.bottom) };
    return [{ item, slug: item.dataset.project!, src: img.currentSrc, pose }];
  });
  const w = 26;
  const h = 13;
  const middle: Pose = {
    x: frame.x - o.x + (frame.width - w) / 2,
    y: frame.y - o.y + (frame.height - h) / 2,
    w,
    h,
    r: 4,
    turn: 0,
    opacity: 0,
    edge: 0,
    top: 0,
    cut: 0,
  };
  return { slots, middle };
}

/** The cards around the open folder: which project, where each is now, where it rests, and where it comes from. */
export function readCards(layer: HTMLElement, wide: boolean) {
  const { flights, rise } = flightsOf(wide);
  const o = layer.getBoundingClientRect();
  return [...document.querySelectorAll<HTMLElement>("[data-card]")].map((card, i) => {
    const style = getComputedStyle(card);
    const m = new DOMMatrix(style.transform);
    const at = card.getBoundingClientRect();
    const scene = card.closest<HTMLElement>("[data-scene]")!.getBoundingClientRect();
    const pose = (cx: number, cy: number, scale: number, turn: number, opacity: number): Pose => {
      const w = card.offsetWidth * scale;
      const h = card.offsetHeight * scale;
      return { x: cx - o.x - w / 2, y: cy - o.y - h / 2, w, h, r: RADIUS.card, turn, opacity, edge: 4, top: 0, cut: 0 };
    };
    const { x, y, r, s } = flights[i];
    const folder = card.parentElement!.getBoundingClientRect();
    return {
      slug: card.dataset.card!,
      src: card.querySelector("img")?.currentSrc ?? "",
      now: pose(
        at.x + at.width / 2,
        at.y + at.height / 2,
        Math.hypot(m.a, m.b),
        (Math.atan2(m.b, m.a) * 180) / Math.PI,
        +style.opacity,
      ),
      rest: pose(
        folder.x + folder.width / 2 + x * card.offsetWidth,
        folder.y + folder.height * 0.58 + Math.max(y * card.offsetHeight, -rise * scene.height),
        s,
        r,
        1,
      ),
      home: pose(folder.x + folder.width / 2, folder.y + folder.height * 0.58, 0.35, 0, 0),
    };
  });
}
