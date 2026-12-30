"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotionConfig,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { holdPage } from "@/lib/smooth-scroll";
import { cues, PULL, returning, scenes, scrollAt } from "@/lib/timeline";
import { slotRect, useBox, useSkipped, type Box } from "@/lib/use-box";
import { springs, useCue } from "@/lib/use-cue";
import { useWide } from "@/lib/use-wide";
import { Spidey, useOpenCard } from "./spidey";
import { FlyingTile, LightTile, readCards, readWindow, TILES, waitFor, type Slot, type Tile } from "./flying-tiles";
import { cardsFree, folderAt, FolderArt, FolderFront, FRONT, packed } from "./folder";
import { TrafficLights } from "./icons";
import { useOS } from "./os-provider";

const spots = ["card", "typing", "reply", "folder", "window", "bubble"] as const;
type Spot = (typeof spots)[number];
/** "away" is everything before the paragraph, where it has nothing to do. */
type Place = Spot | "away";

const OPEN = -38; // degrees, how far the folder's front leans

const placeAt = (b: number): Place => {
  if (b < cues.grow) return "away";
  if (b < cues.ask) return "card";
  if (b < cues.reply) return "typing";
  if (b < cues.folder) return "reply";
  if (b < cues.desk) return "folder";
  return b < cues.chat ? "window" : "bubble";
};

/** Seconds before it sets off, so what surrounds it can clear out of the way first. */
const delayTo = (to: Spot, from: Spot) => {
  if (to === "folder") return from === "window" ? 0.16 : 0.04;
  if (to === "window") return from === "bubble" ? 0.05 : 0.04;
  if (to === "bubble") return 0.4; // the project pictures are gone first
  if (from === "card") return PULL + 0.04; // the paragraph falls in first
  return from === "folder" ? 0.14 : 0;
};

/** Seconds before its look changes. */
const fadeTo = (to: Spot, from: Spot) => {
  if (to === "folder") return from === "window" ? 0.16 : 0.08;
  if (to === "window") return 0.12;
  if (to === "bubble") return 0.36;
  if (from === "card") return PULL + 0.1;
  return from === "folder" ? 0.2 : 0;
};

const bubble = "bubble absolute! inset-0 size-full! max-w-none! rounded-[inherit]! p-0!";

const nameOf = (spot: Spot) => (spot === "typing" ? "typing-dots" : spot);
/** The element this object stands in for. Only it is told to show or hide: a variable further up
    would make the browser go over the whole page again. */
const real = (spot: Spot) => document.querySelector<HTMLElement>(`[data-slot=${nameOf(spot)}]`);
const showCards = (on: boolean) =>
  document
    .querySelectorAll<HTMLElement>("[data-card]")
    .forEach((card) => card.style.setProperty("--show-cards", on ? "1" : "0"));

function measure(layer: HTMLElement, spot: Spot, wide: boolean): Box | null {
  // The last bubble must be in view to be a target, so a scrolled chat goes back to its start.
  if (spot === "bubble") document.querySelector("[data-slot=bubble]")?.closest("[role=log]")?.scrollTo(0, 0);
  const slot = slotRect(nameOf(spot), layer);
  if (!slot) return null;
  // The object is only the folder's front. The back and the tab stick out above it.
  if (spot === "folder") {
    slot.y += slot.h * FRONT;
    slot.h *= 1 - FRONT;
  }
  // On small screens the window goes on far below. What can't be seen needn't be drawn.
  if (spot === "window") {
    // It does cover the screen to its edge, which is lower once the browser's toolbar is away, and
    // its round corners are below that.
    const low = wide ? 0 : window.innerHeight + 32;
    const end = Math.min(Math.max(slot.y + slot.h, low), layer.offsetHeight * 2);
    slot.y = Math.max(slot.y, -60);
    slot.h = end - slot.y;
  }
  const r = { card: slot.h * 0.233, folder: 16, window: 24 }[spot as string] ?? Math.min(slot.h / 2, 32);
  return { ...slot, r, turn: 0 };
}

/** How far each picture leans in the pile they make in the middle of the window. */
const lean = [-16, 11, -7, 14, -12, 9];

/** Seconds between one project picture setting off and the next. */
const STEP = 0.025;
/** On small screens they land on time. A spring goes on for a second after it looks still, and the
    list may scroll by then. */
const FLIGHT = { duration: 0.46, ease: [0.2, 0.8, 0.2, 1] } as const;
/** As many pictures as a phone shows of the list. Around the folder there are fewer cards. */
const PHONE_TILES = 8;
const PHONE_CARDS = 4;
/** The cards of the folder drop into the window one by one, once it has opened a little. Each moves like
    `springs.move`, but is done in time for the dock, which comes up right under the last ones. */
const DEAL = { lead: 0.1, step: 0.08, duration: 0.8 };
const spring = (t: number) => 1 - Math.exp(-8.38 * t) * (Math.cos(6.28 * t) + 1.333 * Math.sin(6.28 * t));
const settle = (p: number) => spring(p * DEAL.duration) + (1 - spring(DEAL.duration)) * p;
/** Seconds until the last card lies in the window. What is left then is a few pixels. */
const DROPPED = DEAL.lead + (PHONE_CARDS - 1) * DEAL.step + 0.5;
/** Between the window and the last bubble, in one short movement either way. */
const CHAT = { type: "spring", visualDuration: 0.38, bounce: 0.12 } as const;
/** Into the folder it slows down to a stop. A spring would still be past its place when the real one
    takes over, which then looks like it slips sideways. */
const LANDING = { duration: 0.56, ease: [0.2, 0.8, 0.2, 1] } as const;

/**
 * The window goes back into its folder in one go, in seconds: it turns blue where
 * it is, the pictures gather over the mouth, the front leans out, they drop in, and it shuts.
 */
const FOLD = { cover: 0.1, lean: 0.24, drop: 0.42, shut: 0.64, end: 1.1 };

const waitForNone = () =>
  document.querySelectorAll("[data-waiting]").forEach((item) => item.removeAttribute("data-waiting"));

/**
 * One object is the card, the typing dots, the answer, the folder, the window and the last chat bubble.
 * It only shows while it travels. In between, the real element is visible, which each one
 * reads from a variable of its own, such as `--show-folder`.
 */
export function WindowMorph({ beat, folderBeat }: { beat: MotionValue<number>; folderBeat: MotionValue<number> }) {
  const { t } = useOS();
  const layer = useRef<HTMLDivElement>(null);
  const calm = useReducedMotionConfig();
  const box = useBox();
  const opacity = useMotionValue(0);
  const contentVisibility = useSkipped(opacity);
  const wide = useWide();
  const Picture = wide ? FlyingTile : LightTile;
  // The front leans as the real one does, and closes as the folder grows. Leaning, a
  // window-sized front would look bent.
  const open = useCue(folderBeat, cues.open, { delay: 0.1, duration: springs.bounce.visualDuration, bounce: springs.bounce.bounce });
  const shut = useMotionValue(0);
  // How far the back sticks out. It sinks behind the front as the folder grows into the window.
  const stand = useMotionValue(1);
  const backTop = useTransform(stand, (s) => `${(-FRONT / (1 - FRONT)) * 100 * s}%`);
  // Leaning again to let the pictures in, and whether the front is drawn over them.
  const letIn = useMotionValue(0);
  const over = useMotionValue(0);
  const overVisibility = useSkipped(over);
  const lid = useTransform(() => (open.get() * (1 - shut.get()) + letIn.get()) * OPEN);
  const [place, setPlace] = useState<Place>("away");
  const last = useRef<Place | null>(null);
  const flying = useRef(false);
  const tiles = useRef<(Tile | null)[]>([]);
  const carried = useRef<string[]>([]); // which project each of them has
  const unfolded = useOpenCard(beat);

  useEffect(() => {
    const check = (b: number) => setPlace(placeAt(b));
    check(beat.get());
    return beat.on("change", check);
  }, [beat]);

  // On small screens the window scrolls with the page, also while this is on its way to it.
  const drift = useMotionValue(0);
  // Growing out of the last bubble it is somewhere halfway down the list, and only has to cover the
  // screen. Moving along with the page, it would leave the wallpaper bare above it.
  const pinned = useMotionValue(0);
  const y = useTransform(() => box.style.y.get() + (pinned.get() ? 0 : drift.get()));
  const origin = useRef<number | null>(null);
  useEffect(() => {
    const follow = () => {
      if (origin.current === null || !(flying.current || opacity.get() || tiles.current.some((tile) => tile?.busy()))) return;
      drift.set(real("window")!.getBoundingClientRect().top - origin.current);
    };
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, [drift, opacity]);

  const spot = place === "away" ? "card" : place;
  const [face, setFace] = useState<{ spot: Spot; from: Spot; back: boolean }>({ spot, from: spot, back: false });
  if (face.spot !== spot)
    setFace({ spot, from: face.spot, back: spots.indexOf(spot) < spots.indexOf(face.spot) });

  /** Shows the real element for one spot, or for none while the object is on its way. */
  const show = useCallback((at: Spot | null) => {
    spots.forEach((s) => real(s)?.style.setProperty(`--show-${s}`, s === at ? "1" : "0"));
  }, []);

  /**
   * The project pictures travel on their own, over the window: from around the folder into the
   * window, back into the folder through its mouth, and to the middle before the last bubble.
   */
  const moveTiles = useCallback((root: HTMLElement, to: Spot, from: Spot, goal: Box, delay: number, landed: boolean): { stop: () => void }[] => {
    const all = tiles.current.filter((tile) => tile !== null);
    const { slots, middle } = readWindow(root);
    // On small screens the whole list is there, however far down. Only what is in view comes along.
    const screen = root.offsetHeight;
    const gather = !wide && (to === "bubble" || from === "bubble");
    if (gather) Object.assign(middle, { x: (root.offsetWidth - middle.w) / 2, y: (screen - middle.h) / 2 });
    const inView = ({ pose }: Slot) => wide || (pose.y + pose.h > 0 && pose.y < screen);
    const cards = readCards(root, wide);
    // One that is still in the air keeps its project. The others take what is left, in order.
    const taken = all.map((tile, i) => (tile.busy() ? carried.current[i] : null));
    const left = slots.filter((s) => !taken.includes(s.slug) && inView(s));
    const most = wide || gather ? all.length : PHONE_CARDS;
    const own = all.map((tile, i) => (tile.busy() || i >= most ? undefined : left.shift()));
    const count = own.filter(Boolean).length;
    const slotOf = (slug: string) => slots.find((s) => s.slug === slug);
    // Anywhere but the last bubble, they end where the window itself is going.
    const end = to === "bubble" || to === "window" ? middle : { ...middle, x: goal.x + (goal.w - middle.w) / 2, y: goal.y + (goal.h - middle.h) / 2 };
    const pile = (i: number) => ({
      ...end,
      x: end.x + ((i % 3) - 1) * 9,
      y: end.y + (i % 6 < 3 ? -4 : 4),
      turn: lean[i % lean.length],
      edge: 2,
    });
    // One that is in the air already goes on at once. Waiting its turn, it would hang there.
    const turn = (i: number, moving: boolean, step = STEP) => (moving ? i * 0.02 : delay + i * step);
    const flight = (wait: number) =>
      wide ? ({ ...springs.move, bounce: 0.18, delay: wait } as const) : ({ ...FLIGHT, delay: wait } as const);

    if (to === "window") {
      showCards(false);
      const turnedBack = taken.some(Boolean);
      return all.flatMap((tile, i) => {
        const card = from === "bubble" || turnedBack ? undefined : cards[i];
        // Out of the folder only as many come as there are cards. Any others are in the window already.
        if (!tile.busy() && !card && (from !== "bubble" || !own[i])) return [];
        // Jumped past the folder, its cards never came out. They are in the window with the rest.
        if (!tile.busy() && card && !card.now.opacity) return [];
        const slot = tile.busy() ? slotOf(carried.current[i]) : card ? slotOf(card.slug) : own[i];
        const moving =
          tile.busy() || (!!card && card.now.opacity > 0 && Math.hypot(card.now.x - card.rest.x, card.now.y - card.rest.y) > 8);
        const dealt = !wide && !!card && !tile.busy();
        const wait = dealt ? DEAL.lead + i * DEAL.step : turn(i, moving);
        if (!tile.busy()) {
          carried.current[i] = slot?.slug ?? card!.slug;
          tile.show(slot?.src || card!.src);
          tile.jump(card ? card.now : pile(i));
        }
        if (slot) waitFor(slot, "all");
        // Its words come in as it is about to land.
        const words = setTimeout(() => slot && waitFor(slot, "picture"), (wait + 0.3) * 1000);
        const target = slot?.pose ?? middle;
        const runs: ReturnType<Tile["fly"]> = [];
        let current = true;
        let unwatch = () => {};
        const leave = () => {
          tile.hide();
          if (slot) waitFor(slot, null);
        };
        // It stays until the empty window has dissolved. The real picture is still covered before that,
        // and would blink. It goes on listening until the next move: one that stops while they are all
        // being told makes the next one miss it, and that picture would stay for good.
        const go = (late: number) => {
          runs.push(
            ...tile.fly(
              target,
              dealt ? { duration: DEAL.duration, ease: settle, delay: late } : flight(late),
              { duration: 0.14, delay: tile.busy() ? 0 : late },
            ),
          );
          Promise.all(runs).then(() => {
            if (!current) return;
            if (opacity.get()) unwatch = opacity.on("change", (o) => !o && leave());
            else leave();
          });
        };
        let turnToGo: ReturnType<typeof setTimeout> | undefined;
        if (dealt && moving) {
          // Still on its way out of the folder, it goes on to its place there until it is its turn.
          runs.push(...tile.fly(card.rest, springs.move));
          turnToGo = setTimeout(() => {
            runs.splice(0).forEach((run) => run.stop());
            go(0);
          }, wait * 1000);
        } else go(wait);
        const forget = (): void => {
          current = false;
          unwatch();
          clearTimeout(words);
          clearTimeout(turnToGo);
          runs.forEach((run) => run.stop());
        };
        return [{ stop: forget }];
      });
    }

    // Above the rim, close together and still leaning, then straight down behind the front.
    const w = goal.w * 0.46;
    const over = (i: number) => ({
      x: goal.x + goal.w / 2 - w / 2 + ((i % 3) - 1) * goal.w * 0.19,
      y: goal.y - w * (i % 2 ? 0.6 : 0.5),
      w,
      h: w / 2,
      r: 10,
      turn: lean[i % lean.length] * 0.7,
      opacity: 1,
      edge: 3,
      top: 0,
      cut: 0,
    });
    const inside = (i: number) => {
      const from = over(i);
      return { ...from, x: goal.x + (goal.w - w) / 2 + (from.x - goal.x - (goal.w - w) / 2) * 0.7, y: goal.y + goal.h * 0.34, turn: from.turn * 0.3 };
    };
    const step = Math.min(0.022, 0.13 / Math.max(1, slots.length));
    return all.flatMap((tile, i) => {
      const slot = own[i];
      if (!tile.busy()) {
        // Turned back before the window was there, its pictures were never seen in it.
        if (!slot || !landed) return [];
        carried.current[i] = slot.slug;
        tile.show(slot.src);
        tile.jump(slot.pose);
        if (to === "bubble") waitFor(slot, "picture");
      }
      if (to !== "folder") {
        // The last one goes first. They shrink away to nothing, so the window that follows is empty.
        const wait = delay + (slot ? count - 1 - i : 0) * 0.018;
        return tile.fly(pile(i), { type: "spring", visualDuration: 0.3, bounce: 0, delay: wait }, { duration: 0.12, delay: wait + 0.2 });
      }
      const runs = tile.fly(over(i), { type: "spring", visualDuration: 0.36, bounce: 0.08, delay: delay + i * 0.012 });
      // The second flight takes over from the first with the speed it has.
      const drop = setTimeout(
        () => runs.push(...tile.fly(inside(i), { type: "spring", visualDuration: 0.26, bounce: 0 })),
        (FOLD.drop + i * step) * 1000,
      );
      return [{ stop: () => (clearTimeout(drop), runs.forEach((run) => run.stop())) }];
    });
  }, [wide, opacity]);

  useLayoutEffect(() => {
    const root = layer.current;
    if (!root) return;
    const from = last.current;
    last.current = place;
    const land = () => {
      flying.current = false;
      show(spot);
      packed.set(spot !== "window" && spot !== "bubble" ? 1 : 0);
      if (spot === "folder") cardsFree.set(1);
      folderAt.set(spot === "folder" ? "here" : "");
      // Those behind the front go at once, or they would show through it as they dissolve.
      const inside = over.get() > 0;
      over.jump(0);
      letIn.jump(0);
      if (spot !== "window") {
        tiles.current.forEach((tile) => tile?.busy() && tile.hide(inside ? 0 : 0.1));
        showCards(spot !== "bubble");
        waitForNone();
      }
      // The empty window dissolves into the real one, so its contents fade in.
      if (spot === "window" && !calm) animate(opacity, 0, { duration: 0.25 });
      else opacity.jump(0);
    };
    // Before anything is measured. The cards would be dragged along with the list, up behind the menu.
    const letGo = !wide && !calm && from === "folder" && spot === "window" ? holdPage(scrollAt(scenes.work)) : undefined;
    box.style.y.jump(y.get());
    tiles.current.forEach((tile) => tile?.settle());
    drift.jump(0);
    origin.current = spot === "window" ? real("window")!.getBoundingClientRect().top : null;
    pinned.jump(!wide && from === "bubble" && spot === "window" && origin.current! < -60 ? 1 : 0);
    const to = measure(root, spot, wide);
    const still = from === "away" && place !== "window" && place !== "bubble";
    // From the hero, the paragraph's own card is still on its way. See morph.tsx.
    if (!to || !from || from === place || place === "away" || still || calm || returning()) {
      if (to) box.jump(to);
      shut.jump(spot === "window" || spot === "bubble" ? 1 : 0);
      stand.jump(shut.get() ? 0 : 1);
      cardsFree.set(spot === "window" || spot === "bubble" ? 1 : 0);
      tiles.current.forEach((tile) => tile?.hide());
      waitForNone();
      return land();
    }

    const start = from === "away" ? "folder" : from;
    folderAt.set(spot !== "folder" ? "" : start === "window" ? "back" : "coming");
    // Behind the window they take their places unseen, for the pictures to come back to.
    cardsFree.set(spot === "window" || spot === "bubble" || (spot === "folder" && start === "window") ? 1 : 0);
    const landed = !flying.current;
    if (landed) {
      const at = measure(root, start, wide);
      if (at) box.jump(at);
    }
    flying.current = true;
    const fold = spot === "folder" && start === "window";
    // Leaving the window, the empty one first covers the real contents. Going into the folder, that is
    // already blue.
    const cover = fold ? FOLD.cover : start === "window" ? 0.14 : 0;
    if (cover) animate(opacity, 1, { duration: cover });
    else opacity.jump(1);
    const hide = setTimeout(() => {
      show(null);
      if (spot !== "window") waitForNone();
    }, cover * 1000);
    const delay = fold ? FOLD.cover : delayTo(spot, start);
    const chat = spot === "bubble" || start === "bubble";
    const spring = { ...(chat ? CHAT : spot === "folder" && (fold || start !== "window") ? LANDING : springs.morph), delay } as const;
    const runs: { stop: () => void }[] = [
      ...box.fly(to, spring),
      // On small screens the folder stands in the open, where its back would stick out of the window.
      animate(stand, spot === "window" || spot === "bubble" ? 0 : 1, wide || spot !== "window" ? spring : { duration: 0.18, delay }),
    ];
    // The pictures set off together with the window. From the last bubble, it needs some room first.
    if (spot === "window") runs.push(...moveTiles(root, spot, start, to, delay + (start !== "bubble" ? 0.03 : wide ? 0.1 : 0.2), landed));
    // Scrolled on up while they were still going in, they follow to wherever it is going now.
    else if (start === "window" || tiles.current.some((tile) => tile?.busy()))
      runs.push(...moveTiles(root, spot, start, to, fold || spot === "bubble" ? 0.04 : cover, landed));
    if (spot === "window") animate(shut, 1, { duration: wide ? 0.3 : 0.16, delay: 0.06 });
    if (spot === "folder") animate(shut, 0, { duration: 0.3, delay: 0.4 });
    let shutting: ReturnType<typeof setTimeout> | undefined;
    if (fold) {
      runs.push(animate(letIn, 0.62, { duration: 0.2, ease: "easeOut", delay: FOLD.lean }));
      runs.push(animate(over, 1, { duration: 0, delay: FOLD.drop }));
      shutting = setTimeout(
        () => runs.push(animate(letIn, 0, { type: "spring", visualDuration: 0.22, bounce: 0.3 })),
        FOLD.shut * 1000,
      );
    } else {
      over.jump(0);
      if (letIn.get()) animate(letIn, 0, { duration: 0.2 });
    }
    const held = letGo && setTimeout(letGo, DROPPED * 1000);
    let current = true;
    // The window hands over just before it settles, so it isn't seen empty for long. The bubble does
    // once it looks still, as a spring goes on for a while after that.
    const sooner =
      spot === "window" || spot === "bubble" || fold
        ? setTimeout(land, (fold ? FOLD.end : delay + (spot === "bubble" ? 0.58 : 0.42)) * 1000)
        : undefined;
    if (!sooner)
      Promise.all(runs).then(() => {
        if (!current) return;
        clearTimeout(hide); // turned back before it had moved, it lands at once
        land();
      });
    return () => {
      current = false;
      clearTimeout(hide);
      clearTimeout(sooner);
      clearTimeout(shutting);
      clearTimeout(held);
      letGo?.();
      runs.forEach((run) => run.stop());
    };
  }, [place, spot, calm, box, shut, stand, letIn, over, opacity, show, moveTiles, drift, pinned, y, wide]);

  // The words leave before the shape changes much, and the new ones wait until it has. The dots take
  // longest to be wide enough for the answer, which would touch the edge before that. It comes in
  // slowly, so it is still too faint to see until then, and doesn't just pop up in an empty bubble.
  const answers = face.from === "typing" && face.spot === "reply";
  const words = (name: Spot) => {
    const on = face.spot === name;
    const wait = fadeTo(face.spot, face.from) + (!on ? -0.06 : answers ? 0.24 : 0.16);
    return { opacity: on ? 1 : 0, transition: `opacity ${on && answers ? ".36s ease-in-out" : ".14s"} ${wait}s` };
  };
  const tail = { "--tail": face.spot === "typing" || face.spot === "reply" ? 1 : 0 } as React.CSSProperties;

  // It covers the window as the folder already, not as an empty window that turns blue later.
  const sudden = face.spot === "folder" && face.from === "window";
  const look = (name: Spot) => {
    const on = face.spot === name;
    const wait = fadeTo(face.spot, face.from);
    const fades = on ? !face.back : face.back;
    return {
      "data-face": name,
      className: "absolute inset-0 rounded-[inherit]",
      style: {
        zIndex: spots.indexOf(name),
        opacity: on ? 1 : 0,
        transition: sudden ? "none" : fades ? `opacity .24s ${wait}s` : `opacity 0s ${on ? 0 : wait + 0.24}s`,
      } as React.CSSProperties,
    };
  };

  return (
    <div ref={layer} data-scene aria-hidden className="morph-layer pointer-events-none">
      {/* While the paragraph's own card is up, this one is kept up to date to take over from it. */}
      <motion.div
        id="window-morph"
        style={{ ...box.style, y, opacity, contentVisibility: place === "card" ? "visible" : contentVisibility }}
        className="absolute top-0 left-0"
      >
        <span {...look("card")}>
          <span className="spidey-size absolute inset-0 rounded-[inherit]">
            <Spidey open={unfolded} plain={face.spot !== "card"} className="size-full rounded-[inherit]" />
          </span>
        </span>
        <span {...look("typing")}>
          <span data-tail style={tail} className={`${bubble} typing text-xl sm:text-2xl`}>
            <span className="absolute inset-0 flex items-center justify-center gap-1.5" style={words("typing")}>
              <i />
              <i />
              <i />
            </span>
          </span>
        </span>
        <span {...look("reply")}>
          <span data-tail style={tail} className={`${bubble} text-xl sm:text-2xl`}>
            <span className="absolute inset-0 flex items-center overflow-hidden rounded-[inherit] px-[1em]">
              <span className="whitespace-nowrap" style={words("reply")}>
                {t.reply}
              </span>
            </span>
          </span>
        </span>
        <span {...look("folder")}>
          <motion.span style={{ top: backTop }} className="absolute inset-x-0 bottom-0 block">
            <FolderArt lid={lid} />
          </motion.span>
        </span>
        <span {...look("window")}>
          <span className="absolute inset-0 overflow-hidden rounded-[inherit] bg-panel shadow-window">
            <span
              style={{
                opacity: face.spot === "bubble" ? 0 : 1,
                transition: "opacity .16s .2s",
              }}
              className="absolute inset-y-2 left-2 hidden w-52 max-w-[30%] overflow-hidden rounded-2xl bg-side p-5 lg:block shadow-[inset_0_0_0_1px_var(--line)]"
            >
              <TrafficLights />
            </span>
          </span>
        </span>
        <span {...look("bubble")}>
          {/* As large as the real one, and broken into the same lines, however wide this is now. */}
          <span className={`${bubble} flex! items-center px-[1em]! text-lg sm:text-xl`}>
            <span className="w-max max-w-[calc(min(78vw,30rem)-2em)] shrink-0">{t.anything}</span>
          </span>
        </span>
      </motion.div>
      {Array.from({ length: wide ? TILES : PHONE_TILES }, (_, i) => (
        <Picture
          key={i}
          drift={drift}
          ref={(tile) => {
            tiles.current[i] = tile;
          }}
        />
      ))}
      {/* The folder's front once more, for the pictures to disappear behind. */}
      <motion.div style={{ ...box.style, y, opacity: over, visibility: overVisibility }} className="absolute top-0 left-0">
        <FolderFront lid={lid} />
      </motion.div>
    </div>
  );
}
