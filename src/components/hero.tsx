"use client";

import { ArrowRight } from "lucide-react";
import { animate, useReducedMotionConfig } from "motion/react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { appSpot, flown, phoneBox, type Flown } from "@/lib/phone-frame";
import { bootLeft } from "@/lib/timeline";
import { isWide } from "@/lib/is-wide";
import { useOS, type Device } from "./os-provider";
import { Stickers } from "./stickers";
import { Verb } from "./verb";

type Kind = "word" | "key" | "extra" | "sticker";

/** Fades a word in, still blurred until it is half there. Phones can't keep up with the blur. */
const focus = (node: HTMLElement, delay: number) => {
  animate(node, { opacity: 1 }, { duration: 0.3, delay, ease: "linear" });
  if (isWide()) animate(node, { filter: ["blur(8px)", "blur(6px)", "blur(0px)"] }, { duration: 0.4, delay, times: [0, 0.4, 1], ease: "linear" });
};

/** The middle of a node, from the layout, which the running animations don't affect. */
function centre(node: HTMLElement, el: HTMLElement) {
  let [x, y] = [node.offsetWidth / 2, node.offsetHeight / 2];
  for (let n: HTMLElement | null = node; n && n !== el; n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return [x, y];
}

/**
 * Everything marked `data-fly` lives around the photo. Leaving the hero, it all falls into
 * the photo, and coming back it bursts out again. After the lock screen it is told in order: the
 * photo lands, its line spreads out from it, the next lines rise word by word, each key drops
 * once its line can be read, and the stickers are stuck on last.
 */
function useFly(root: React.RefObject<HTMLElement | null>, on: boolean, locked: boolean) {
  const calm = useReducedMotionConfig();
  const played = useRef(false);
  const was = useRef(false);
  useLayoutEffect(() => {
    if (locked) played.current = false;
    const el = root.current;
    if (!el || on === was.current) return;
    was.current = on;
    const first = on && !played.current;
    if (on) played.current = true;

    const photo = el.querySelector<HTMLElement>("[data-slot=photo]");
    if (!photo) return;
    const [px, py] = centre(photo, el);
    const boot = bootLeft();
    // The photo flies here first, from the loading screen or from the chat. See morph.tsx.
    const start = boot ? boot + 0.34 : 0.5;
    const lines = [...el.querySelectorAll(".headline > span")];
    let words = 0;
    const ready = lines.map(() => 0); // when each line can be read
    const count = { word: 0, key: 0, extra: 0, sticker: 0 };
    const nodes = [...el.querySelectorAll<HTMLElement>("[data-fly]")];
    // All measured before the first one moves, or the browser would lay out the page again for each.
    const centres = new Map(nodes.map((node) => [node, centre(node, el)]));
    nodes.forEach((node) => {
      const kind = node.dataset.fly as Kind;
      const i = count[kind]++;
      const [cx, cy] = centres.get(node)!;
      const away = { x: px - cx, y: py - cy };
      if (calm) {
        animate(node, { x: 0, y: 0, scale: 1, opacity: on ? 1 : 0 }, { duration: 0 });
        return;
      }
      const near = Math.min(1, Math.hypot(away.x, away.y) / 900);
      if (!on) {
        // The nearest tumble in first. The stickers lie all around, so they take turns instead.
        const sticker = kind === "sticker";
        const delay = sticker ? i * 0.045 : near * 0.2;
        const rotate = Math.max(-28, Math.min(28, away.x * 0.07));
        animate(node, { ...away, scale: sticker ? 0.12 : 0.16, rotate }, { type: "spring", duration: 0.46, bounce: 0, delay });
        animate(node, { opacity: 0 }, { duration: 0.14, delay: delay + (sticker ? 0.19 : 0.15) });
        return;
      }
      const home = { x: 0, y: 0, scale: 1, rotate: 0 };
      const line = lines.findIndex((l) => l.contains(node));
      if (first) animate(node, home, { duration: 0 }); // it may still lie in the photo
      if (!first) {
        const delay = 0.1 + (kind === "sticker" ? i * 0.045 : near * 0.16);
        animate(node, home, { type: "spring", duration: 0.58, bounce: 0.16, delay });
        animate(node, { opacity: 1 }, { duration: 0.14, delay });
      } else if (kind === "word" && line === 0) {
        const delay = start;
        animate(node, { x: [Math.max(-170, Math.min(170, away.x)), 0] }, { type: "spring", duration: 0.55, bounce: 0.1, delay });
        focus(node, delay);
        ready[0] = delay + 0.2;
      } else if (kind === "word") {
        const delay = start + 0.24 + words++ * 0.06;
        animate(node, { y: [44, 0] }, { type: "spring", duration: 0.6, bounce: 0.12, delay });
        focus(node, delay);
        ready[line] = delay + 0.12;
      } else if (kind === "extra") {
        const delay = start + 0.95 + i * 0.09;
        animate(node, { y: [18, 0] }, { type: "spring", duration: 0.5, bounce: 0.2, delay });
        animate(node, { opacity: 1 }, { duration: 0.25, delay });
      } else if (kind === "sticker") {
        const delay = start + 1.35 + i * 0.09;
        animate(node, { scale: [1.7, 1], rotate: [i % 2 ? 24 : -24, 0] }, { type: "spring", duration: 0.45, bounce: 0.35, delay });
        animate(node, { opacity: 1 }, { duration: 0.1, delay });
      }
    });
    if (first && !calm)
      el.querySelectorAll<HTMLElement>("[data-fly=key]").forEach((node, i) => {
        const line = lines.findIndex((l) => l.contains(node));
        const delay = ready[line] + (lines[line].querySelector("[data-fly=key]") === node ? 0 : 0.14);
        const [, cy] = centres.get(node)!;
        animate(node, { y: [-cy - 160, 0], rotate: [i % 2 ? 70 : -70, 0] }, { type: "spring", duration: 0.8, bounce: 0.34, delay });
        animate(node, { opacity: 1 }, { duration: 0.05, delay });
      });
  }, [on, locked, calm, root]);
}

/**
 * As the page turns into a phone, the keys become its first apps and the words after them their
 * names. The rest of the page fades. On the way back it all returns to its line. The photo does
 * the same in morph.tsx.
 */
function dock(el: HTMLElement, docked: boolean, on: boolean, calm: boolean | null, again = false) {
  const spring = { type: "spring", visualDuration: 0.42, bounce: 0.16 } as const;
  const box = phoneBox(el.offsetWidth, el.offsetHeight);
  const nodes = [...el.querySelectorAll<HTMLElement>("[data-fly]")];
  let stuck = 0;
  const nameOf = (app: string) => nodes.filter((n) => n.dataset.fly === "word" && n.dataset.app === app);
  nodes.forEach((node) => {
    const app = node.dataset.app as Flown | undefined;
    const key = node.querySelector<HTMLElement>(".key");
    key?.toggleAttribute("data-flat", docked);
    if (key && docked) {
      // It may still lean towards the pointer that pressed it.
      const cap = key.querySelector<HTMLElement>(".key-cap");
      cap?.style.removeProperty("--rx");
      cap?.style.removeProperty("--ry");
    }
    if (app && !key) node.style.color = docked ? "#fff" : "";
    if (!docked && !on) return; // scrolled on: useFly takes it from here
    if (calm) {
      animate(node, { opacity: docked && !key ? 0 : 1 }, { duration: 0 });
      if (!key) return;
    }
    if (!docked) {
      if (!calm && node.dataset.fly === "sticker") {
        // Stuck on again, one by one, once the line is back.
        const i = stuck++;
        const delay = 0.34 + i * 0.08;
        animate(node, { x: 0, y: 0 }, { duration: 0 });
        animate(
          node,
          { scale: [1.7, 1], rotate: [i % 2 ? 24 : -24, 0] },
          { type: "spring", duration: 0.45, bounce: 0.35, delay },
        );
        animate(node, { opacity: 1 }, { duration: 0.1, delay });
        return;
      }
      const home = { x: 0, y: 0, scale: 1, rotate: 0 };
      animate(node, home, calm || !app ? { duration: 0 } : spring);
      if (!calm) animate(node, { opacity: 1 }, { duration: app ? 0.08 : 0.22, delay: app ? 0 : 0.16 });
      return;
    }
    if (!app) {
      animate(node, { opacity: 0 }, { duration: 0.14 });
      return;
    }
    const at = appSpot(box, app);
    const [cx, cy] = centre(node, el);
    if (key) {
      const to = { x: at.x - cx, y: at.y - cy, scale: at.size / node.offsetWidth, rotate: 0 };
      animate(node, to, calm ? { duration: 0 } : { ...spring, delay: again ? 0 : flown.indexOf(app) * 0.025 });
      return;
    }
    // A name can be more than one word. They stay side by side.
    const words = nameOf(app).map((n) => ({ x: centre(n, el)[0], w: n.offsetWidth }));
    const [from, to] = [words[0], words[words.length - 1]];
    const middle = (from.x - from.w / 2 + to.x + to.w / 2) / 2;
    const scale = (12 * box.u) / parseFloat(getComputedStyle(node).fontSize);
    animate(node, { x: at.x + (cx - middle) * scale - cx, y: at.label - cy, scale }, spring);
    animate(node, { opacity: 0 }, { duration: 0.12, delay: 0.36 });
  });
}

function useDock(root: React.RefObject<HTMLElement | null>, docked: boolean, on: boolean) {
  const calm = useReducedMotionConfig();
  const was = useRef(false);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || docked === was.current) return;
    was.current = docked;
    dock(el, docked, on, calm);
  }, [docked, on, calm, root]);

  // The verb may still be changing as the key is pressed, which moves its line along.
  useEffect(() => {
    const el = root.current;
    if (!el || !docked) return;
    const where = () => [...el.querySelectorAll<HTMLElement>("[data-fly=key]")].map((n) => centre(n, el)).join();
    let last = where();
    const observer = new ResizeObserver(() => {
      if (where() === last) return;
      last = where();
      dock(el, docked, on, calm, true);
    });
    el.querySelectorAll(".headline, .headline > span, [data-verb]").forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [docked, on, calm, root]);
}

const keys: Record<string, Device> = { "[web]": "web", "[phone]": "phone", "[game]": "game" };

/** The app a word names on the phone: the photo or key before it, up to the next quiet word. */
function appOf(tokens: string[], at: number): Flown | undefined {
  if (/^[_[]/.test(tokens[at])) return;
  for (let i = at - 1; i >= 0 && !tokens[i].startsWith("_"); i--) {
    if (tokens[i] === "[photo]") return "photo";
    if (keys[tokens[i]]) return keys[tokens[i]];
  }
}

export function Hero({
  on,
  onPhoto,
  onKey,
}: {
  on: boolean;
  onPhoto: (over: boolean) => void;
  onKey: (device: Device) => void;
}) {
  const { t, goTo, phase, device } = useOS();
  const root = useRef<HTMLElement>(null);
  useFly(root, on, phase === "lock");
  useDock(root, device === "phone", on);
  const fly = "opacity-0 will-change-transform";

  return (
    <section
      ref={root}
      inert={!on || !!device}
      className={`absolute inset-0 ${on ? "pointer-events-auto" : "pointer-events-none"}`}
    >
      <Stickers stage={root} />
      <div className="hero-block">
        <div className="headline">
          {t.hero.lines.map((line, l) => (
            <span key={l} className="block whitespace-nowrap">
              {line.split(" ").map((token, i) => {
                // On phones the word after [br] starts its line.
                const space = i ? (line.split(" ")[i - 1] === "[br]" ? "md:ml-[.24em]" : "ml-[.24em]") : "";
                if (token === "[photo]")
                  return (
                    <span
                      key={i}
                      data-slot="photo"
                      onPointerEnter={() => onPhoto(true)}
                      onPointerLeave={() => onPhoto(false)}
                      className={`${space} relative -top-[.06em] -my-[.1em] inline-block size-(--face) align-middle`}
                    />
                  );
                if (token === "[verb]")
                  return (
                    <span key={i} data-fly="word" className={`${space} ${fly} inline-block`}>
                      <Verb play={on && !device} />
                    </span>
                  );
                if (token === "[br]") return <br key={i} className="md:hidden" />;
                if (token === "[open]")
                  return (
                    // Next to the name there is no room for it on phones, so it goes below the headline.
                    <span
                      key={i}
                      data-fly="extra"
                      className={`${fly} inline-block align-middle tracking-normal max-md:absolute max-md:top-full max-md:left-0 max-md:mt-4 md:ml-5`}
                    >
                      <button
                        type="button"
                        onClick={() => goTo("chat")}
                        className="flex h-8 items-center gap-1.5 rounded-full bg-panel px-3 text-xs font-medium sm:h-10 sm:gap-2 sm:px-4 sm:text-sm shadow-[0_0_0_1px_var(--line),0_8px_20px_-10px_rgb(0_0_0/.3)] transition-transform hover:scale-104"
                      >
                        <span className="size-2 rounded-full bg-[#2fc552]" /> {t.open}
                      </button>
                    </span>
                  );
                const key = keys[token];
                if (key)
                  return (
                    <span
                      key={i}
                      data-fly="key"
                      data-app={key}
                      className={`${space} ${fly} relative -top-[.08em] inline-block align-middle`}
                    >
                      <Key name={key} label={t.hero[key]} onPress={() => onKey(key)} />
                    </span>
                  );
                return (
                  <span
                    key={i}
                    aria-hidden
                    data-fly="word"
                    data-app={appOf(line.split(" "), i)}
                    className={`${space} ${fly} inline-block transition-colors duration-200 ${token.startsWith("_") ? "text-soft/75" : ""}`}
                  >
                    {token.replace("_", "")}
                  </span>
                );
              })}
            </span>
          ))}
        </div>
        <div className="mt-[4.5svh] flex flex-wrap items-center gap-x-6 gap-y-4 max-md:mt-[calc(4.5svh+3rem)]">
          <span data-fly="extra" className={`${fly} inline-block`}>
            <button
              type="button"
              onClick={() => goTo("work")}
              className="group flex h-12 items-center gap-2 rounded-full bg-accent px-6 font-semibold text-white transition-transform hover:scale-103 active:scale-97"
            >
              {t.skip} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </button>
          </span>
          <p data-fly="extra" className={`${fly} max-w-xs text-soft`}>
            {t.hero.role}
          </p>
        </div>
      </div>
    </section>
  );
}

const LAYERS = 9;

/** A keycap built from stacked layers, so its side is really there when it tilts. */
function Key({ name, label, onPress }: { name: Device; label: string; onPress: () => void }) {
  const cap = useRef<HTMLSpanElement>(null);
  const { t } = useOS();
  const tilt = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    cap.current?.style.setProperty("--ry", `${((e.clientX - box.x) / box.width - 0.5) * 26}deg`);
    cap.current?.style.setProperty("--rx", `${24 - ((e.clientY - box.y) / box.height - 0.5) * 22}deg`);
  };
  const rest = () => {
    cap.current?.style.removeProperty("--ry");
    cap.current?.style.removeProperty("--rx");
  };
  return (
    <button
      type="button"
      className="key"
      data-key={name}
      data-cursor={t.cursor.press}
      aria-label={label}
      onPointerMove={tilt}
      onPointerLeave={rest}
      onClick={onPress}
    >
      <span className="key-shadow" />
      <span ref={cap} className="key-cap">
        {Array.from({ length: LAYERS }, (_, i) => (
          <i key={i} style={{ "--i": i } as React.CSSProperties} />
        ))}
        <span className="key-face">
          <KeyIcon name={name} />
        </span>
      </span>
    </button>
  );
}

function KeyIcon({ name }: { name: Device }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="size-[62%]">
      {name === "web" && (
        <>
          <rect x="4" y="8" width="40" height="32" rx="7" fill="#fff" opacity=".55" />
          <path d="M4 19h40v14a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7z" fill="#fff" />
          <g fill="#fff">
            <circle cx="11" cy="13.5" r="2" />
            <circle cx="17" cy="13.5" r="2" />
            <circle cx="23" cy="13.5" r="2" />
          </g>
        </>
      )}
      {name === "phone" && (
        <>
          <rect x="13" y="3" width="22" height="42" rx="6.500" fill="#fff" />
          <rect x="19.500" y="7" width="9" height="3" rx="1.500" fill="#2a2a2e" />
        </>
      )}
      {name === "game" && (
        <>
          <path d="M24 5l17 9.500L24 24 7 14.500z" fill="#fff" />
          <path d="M7 17.500L22.5 26v17.500L7 35z" fill="#fff" opacity=".75" />
          <path d="M41 17.500L25.5 26v17.500L41 35z" fill="#fff" opacity=".5" />
        </>
      )}
    </svg>
  );
}
