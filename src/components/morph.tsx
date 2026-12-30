"use client";

import { animate, motion, useMotionValue, useReducedMotionConfig, useTransform, type MotionValue } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { bootLeft, cues, returning } from "@/lib/timeline";
import { lens } from "@/lib/lens";
import { bootBox, slotRect, useBox, useSkipped, type Box } from "@/lib/use-box";
import { springs } from "@/lib/use-cue";
import { Spidey, useOpenCard } from "./spidey";
import { Avatar } from "./menu-bar";
import { useOS } from "./os-provider";
import { Words } from "./words";

/** The places the shape visits, in order. Each has a `data-slot` element holding its spot. */
export const spots = ["note", "hey", "typing", "photo", "card"] as const;
export type Spot = (typeof spots)[number];

const easeOut = [0.33, 1, 0.68, 1] as const;
const TILT = -6; // degrees, the photo only

function measure(page: HTMLElement, spot: Spot): Box | null {
  // The lock screen may still be above the page, so its slot is measured from its own corner.
  const slot = slotRect(spot, (spot === "note" && page.parentElement?.querySelector(".lock")) || page);
  if (!slot) return null;
  const { w, h } = slot;
  const r = { note: 27, hey: h / 2, typing: h / 2, photo: w * 0.26, card: h * 0.233 }[spot];
  return { ...slot, r, turn: spot === "photo" ? TILT : 0 };
}

/** The photo is also the first app on the phone that the page can turn into. See phone.tsx. */
function measureApp(page: HTMLElement): Box | null {
  const slot = slotRect("app", page);
  return slot && { ...slot, r: slot.w * 0.24, turn: 0 };
}

/**
 * One object that is the notification, then a bubble, then the photo, then the card.
 * It springs between slots. Once it lands on one that has a real element ("hey" and
 * "card"), it hides and that element takes over, see `--hey` and `--card`.
 */
export function Morph({
  spot,
  beat,
  happy,
  docked,
}: {
  spot: Spot;
  beat: MotionValue<number>;
  happy: boolean;
  docked: boolean;
}) {
  const { t } = useOS();
  const root = useRef<HTMLDivElement>(null);
  const calm = useReducedMotionConfig();
  const { style, jump, fly } = useBox();
  const scale = useMotionValue(1);
  const unfolded = useOpenCard(beat);
  const opacity = useMotionValue(0);
  const contentVisibility = useSkipped(opacity);
  // The typing dots slide out from under the first message, so what is still above this line is cut.
  const line = useMotionValue(-1);
  const clipPath = useTransform(() => {
    const under = line.get() - style.y.get();
    return under > 0 ? `inset(${under}px -20px -20px)` : "none";
  });
  const last = useRef<Spot | null>(null);
  const flying = useRef(false);
  const redo = useRef(false);

  // Which way it travels decides which layer has to cover the other while they swap.
  const [face, setFace] = useState({ spot, from: spot, back: false });
  if (face.spot !== spot)
    setFace({ spot, from: face.spot, back: spots.indexOf(spot) < spots.indexOf(face.spot) });

  /** Tells the page whether the real "hey" bubble or card may show. */
  const hand = useCallback((name: "--hey" | "--card", on: boolean) => {
    root.current?.closest<HTMLElement>("#stage")?.style.setProperty(name, on ? "1" : "0");
  }, []);
  const land = useCallback(
    (at: Spot) => {
      flying.current = false;
      if (at !== "hey" && at !== "card") return;
      hand(`--${at}`, true);
      opacity.jump(0);
      // Now, not with the next frame, or both would show at once and their shadows add up.
      if (root.current) root.current.style.opacity = "0";
    },
    [hand, opacity],
  );

  useLayoutEffect(() => {
    const page = root.current?.closest<HTMLElement>("[data-page]");
    const to = page && measure(page, spot);
    if (!to) return;
    const from = redo.current && last.current === spot ? null : last.current;
    redo.current = false;
    last.current = spot;
    if (from === spot) return jump(to);
    if (spot !== "card") hand("--card", false);
    if (from === "card" && !flying.current) {
      const start = measure(page, "card");
      if (start) jump(start);
    }
    if (spot === "note") hand("--hey", false);
    if (spot === "typing" && from !== "hey") hand("--hey", true);
    if (spot === "note" && from === "typing") {
      // Locking again: the first message is what turns back into the notification.
      const start = measure(page, "hey");
      if (start) jump(start);
    }
    const still = calm || returning();
    const emerging = spot === "typing" && from === "hey" && !still;
    const under = emerging && measure(page, "hey");
    if (under) {
      // On a phone the reply starts below the first message. Stay clear of it.
      const reply = slotRect("who", page);
      jump({ ...under, w: reply ? Math.min(under.w, reply.x - under.x - 12) : under.w });
    }
    line.jump(under ? under.y + under.h : -1);
    const popping = spot === "typing" && from !== "photo" && !emerging;
    if (popping || !from || still) jump(to);
    opacity.jump(1);

    const wait = from || still ? 0 : bootLeft();
    const at = spot === "note" && wait && slotRect("note-face", page.parentElement?.querySelector(".lock") || page);
    if (at) {
      // The portrait lands here first, see flying-face.tsx. Then the notification opens around it.
      const gap = at.x - to.x;
      jump({ ...to, w: at.w + gap * 2 });
      opacity.jump(0);
      flying.current = true;
      const delay = wait + 0.42;
      const text = root.current?.querySelector("[data-note-text]");
      const runs = fly(to, { ...springs.morph, delay });
      // The glass fades in by itself. Inside something see-through it has nothing behind it to blur,
      // and would only frost over once that is solid.
      const glass = root.current?.querySelector<HTMLElement>(".glass");
      const frost = (seen: number) => {
        if (seen > 0) opacity.jump(1);
        glass?.style.setProperty("opacity", `${seen}`);
      };
      runs.push(animate(0, 1, { duration: 0.16, delay, onUpdate: frost }));
      const fade = text && animate(text, { opacity: [0, 1] }, { duration: 0.25, delay: delay + 0.22 });
      let current = true;
      Promise.all(runs).then(() => current && land(spot));
      return () => {
        current = false;
        runs.forEach((run) => run.stop());
        glass?.style.removeProperty("opacity");
        fade?.complete();
        // React runs effects twice while developing. The second run has to start over.
        redo.current = flying.current;
      };
    }

    let delay = 0;
    if (!from && spot === "photo" && !still) {
      // Take over from the loading picture, which sits in the middle of the screen.
      jump(bootBox(page));
      delay = wait;
    } else if (!from || still) return land(spot);
    if (popping) {
      const pop = animate(scale, [0.4, 1], springs.pop);
      return () => pop.complete();
    }
    if (spot === "card" || (spot === "typing" && !emerging)) delay = 0.26; // let the hero fall into the photo first

    flying.current = true;
    // Into the card it comes to a stop all at once. A spring would keep on settling by less than
    // a pixel, some sides longer than others, and make the fine lines of the dial tremble.
    const runs = fly(
      to,
      spot === "card" ? { duration: 0.58, ease: easeOut, delay } : { ...springs.morph, visualDuration: 0.6, delay },
    );
    let current = true;
    Promise.all(runs).then(() => current && land(spot));
    // Scrolled ahead before it arrived: hand over now, or it would hang over the next scene.
    const stop = beat.on("change", (b) => {
      if (spot !== "card" || b < cues.grow || !flying.current) return;
      runs.forEach((run) => run.complete());
      land(spot);
    });
    return () => {
      current = false;
      stop();
      runs.forEach((run) => run.stop());
    };
  }, [spot, beat, calm, hand, jump, fly, land, line, opacity, scale]);

  // Into the phone and out of it again. Scrolled away meanwhile, it is already off to the card.
  const wasDocked = useRef(false);
  useLayoutEffect(() => {
    const page = root.current?.closest<HTMLElement>("[data-page]");
    if (!page || docked === wasDocked.current) return;
    wasDocked.current = docked;
    const to = spot === "photo" && (docked ? measureApp(page) : measure(page, spot));
    if (!to) return;
    if (calm) return jump(to);
    flying.current = true;
    let current = true;
    Promise.all(fly(to, { type: "spring", visualDuration: 0.42, bounce: 0.16 })).then(() => {
      if (current) flying.current = false;
    });
    return () => {
      current = false;
    };
  }, [docked, spot, calm, jump, fly]);

  // Follow the slot when the layout changes.
  useEffect(() => {
    const page = root.current?.closest<HTMLElement>("[data-page]");
    if (!page) return;
    const snap = () => {
      const to = docked ? measureApp(page) : measure(page, spot);
      if (to && !flying.current) jump(to);
    };
    const watch = new ResizeObserver(snap);
    watch.observe(page);
    document.fonts?.ready.then(snap);
    return () => watch.disconnect();
  }, [spot, docked, jump]);

  const noted = face.spot === "note";
  // The words go before the shape has changed, and the new ones come once it has.
  const words = (shown: boolean) => ({
    opacity: shown ? 1 : 0,
    transition: `opacity ${shown ? ".2s .22s" : ".1s"}`,
  });
  const tail = (shown: boolean) => ({ "--tail": shown ? 1 : 0 }) as React.CSSProperties;

  const layer = (name: Spot) => {
    const on = face.spot === name;
    const time = noted || (face.spot === "hey" && face.from === "note") ? 0.35 : 0.2;
    // The layer on top fades and the one below is switched, so nothing shows through.
    const wait =
      name === "card" || (name === "photo" && (face.spot === "card" || face.spot === "typing")) ? 0.26 : 0;
    const fades = on ? !face.back : face.back;
    const relocks = noted && face.from === "typing";
    // These two look the same but for the words, so there is nothing to fade.
    const cut = (relocks && name === "typing") || (face.spot === "typing" && face.from === "hey");
    return {
      "data-face": name,
      className: `absolute inset-0 rounded-[inherit] ${relocks && name === "hey" ? "fade-away" : ""}`,
      style: {
        zIndex: spots.indexOf(name),
        opacity: on ? 1 : 0,
        transition: cut ? "none" : fades ? `opacity ${time}s ${wait}s` : `opacity 0s ${on ? 0 : wait + time}s`,
      } as React.CSSProperties,
    };
  };

  return (
    <motion.div
      ref={root}
      aria-hidden
      id="morph"
      style={{ ...style, scale, opacity, contentVisibility }}
      className="pointer-events-none absolute top-0 left-0 z-10"
    >
      <span {...layer("note")}>
        <Note t={t} words={words(noted)} />
      </span>
      <span {...layer("hey")}>
        <span
          data-tail
          style={tail(!noted)}
          className="bubble absolute! inset-0 size-full! max-w-none! rounded-[inherit]! text-xl sm:text-2xl"
        >
          <span className="whitespace-nowrap">
            <Words text={t.hey} on={!noted} />
          </span>
        </span>
      </span>
      <span {...layer("typing")}>
        <motion.span
          data-tail
          style={{ ...tail(face.spot === "typing"), clipPath }}
          className="bubble typing absolute! inset-0 flex! size-full! items-center justify-center gap-1.5 rounded-[inherit]! p-0! text-xl sm:text-2xl"
        >
          <i />
          <i />
          <i />
        </motion.span>
      </span>
      <span {...layer("photo")}>
        <span
          className={`absolute inset-0 overflow-hidden rounded-[inherit] bg-white shadow-[0_14px_34px_-10px_rgb(0_0_0/.45)] transition-[padding] duration-300 ${docked ? "p-0" : "p-[4%]"}`}
        >
          <Avatar className="size-full rounded-[24%]!" happy={happy} />
          {/* The face goes before the mask comes, or both would show at once. */}
          <span
            className="absolute inset-[4%] rounded-[24%]"
            style={{
              background: "var(--red)",
              opacity: face.spot === "card" ? 1 : 0,
              transition: `opacity .14s ${face.spot === "card" ? 0.12 : 0.2}s`,
            }}
          />
        </span>
      </span>
      <span {...layer("card")}>
        <Spidey open={unfolded} bare={face.spot !== "card"} className="spidey-size size-full rounded-[inherit]" />
      </span>
    </motion.div>
  );
}

/**
 * The look of the notification, also used to give its slot the right size. The portrait is
 * left out, as flying-face.tsx draws it on top.
 */
export function Note({
  t,
  slot,
  words,
}: {
  t: ReturnType<typeof useOS>["t"];
  slot?: string;
  words?: React.CSSProperties;
}) {
  return (
    <span
      ref={slot ? undefined : lens}
      className="glass flex size-full items-center gap-3.5 rounded-[inherit] p-4 text-left text-ink [--drop:0_12px_40px_-12px_rgb(0_0_0/.5)]"
    >
      <span data-slot={slot} className="size-13 shrink-0" />
      <span data-note-text className="flex-1 whitespace-nowrap" style={words}>
        <span className="flex items-baseline justify-between font-semibold">
          {site.name} <span className="text-sm font-normal opacity-70">{t.now}</span>
        </span>
        <span className="block">{t.hey}</span>
      </span>
    </span>
  );
}
