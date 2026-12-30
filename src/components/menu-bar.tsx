"use client";

import { Folder, MessageCircle, Moon, Sun, UserRound } from "lucide-react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { langs } from "@/lib/i18n";
import { lens } from "@/lib/lens";
import { tracks } from "@/lib/music";
import { pageFrame } from "@/lib/page-frame";
import { beatAt, cues } from "@/lib/timeline";
import { MusicIsland } from "./music-island";
import { useNow, useOS } from "./os-provider";

const pill = "glass flex h-11 items-center rounded-full";

const glide = { type: "spring", visualDuration: 0.34, bounce: 0.15 } as const;

type Tab = "about" | "work" | "chat";

export function MenuBar() {
  const { t, lang, dark, toggleDark, goTo, phase, device } = useOS();
  const path = usePathname();
  const now = useNow();
  const inProject = path !== `/${lang}`;
  const { scrollY, scrollYProgress } = useScroll();
  const [place, setPlace] = useState<Tab | null>(null);
  // The place that was pressed, until the page gets there. It passes others on the way.
  const [aim, setAim] = useState<Tab | null>(null);
  const width = useTransform(scrollYProgress, (p) => `${p * 100}%`);

  // The first time, it waits until the headline has been told. Scrolling brings it in at once.
  const [introduced, setIntroduced] = useState(inProject);
  useMotionValueEvent(scrollY, "change", (y) => {
    const beat = beatAt(y);
    if (y > 0) setIntroduced(true);
    const at = beat >= cues.chat ? "chat" : beat >= cues.ask ? "work" : beat >= cues.intro ? "about" : null;
    setPlace(at);
    if (at === aim) setAim(null);
  });
  useEffect(() => {
    if (!aim) return;
    // Whoever scrolls on their own goes somewhere else.
    const drop = () => setAim(null);
    const late = setTimeout(drop, 2500);
    window.addEventListener("wheel", drop, { passive: true });
    window.addEventListener("touchmove", drop, { passive: true });
    return () => {
      clearTimeout(late);
      window.removeEventListener("wheel", drop);
      window.removeEventListener("touchmove", drop);
    };
  }, [aim]);

  // It is part of the page, so it goes along into the browser. The other devices have no room for it.
  const visible = inProject || (phase === "hero" && (!device || device === "web"));
  useEffect(() => {
    if (!visible || introduced) return;
    const id = setTimeout(() => setIntroduced(true), 1700);
    return () => clearTimeout(id);
  }, [visible, introduced]);
  const shown = visible && introduced;
  const active = aim ?? (inProject ? "work" : place);
  const tabs = [
    { id: "about", label: t.nav.about, Icon: UserRound },
    { id: "work", label: t.nav.work, Icon: Folder },
    { id: "chat", label: t.nav.chat, Icon: MessageCircle },
  ] as const;

  // The mark stretches on its way, more so the farther it goes.
  const mark = useRef<HTMLSpanElement>(null);
  const at = tabs.findIndex(({ id }) => id === active);
  const was = useRef(at);
  const calm = useReducedMotion();
  useEffect(() => {
    const far = Math.abs(at - was.current);
    const jumped = at < 0 || was.current < 0;
    was.current = at;
    if (!far || jumped || calm || !mark.current) return;
    const run = animate(
      mark.current,
      { scaleX: [1, 1.18 + far * 0.14, 1], scaleY: [1, 0.86, 1] },
      { duration: 0.44, times: [0, 0.36, 1], ease: ["easeOut", [0.3, 1.4, 0.5, 1]] },
    );
    return () => run.complete();
  }, [at, calm]);

  // The tint under the pointer. The tabs change width with the words, so it starts over then.
  const [over, setOver] = useState<{ x: number; width: number } | null>(null);
  const [words, setWords] = useState(!active);
  if (words !== !active) {
    setWords(!active);
    setOver(null);
  }

  return (
    <motion.div style={{ transform: pageFrame }} className="fixed inset-x-0 top-0 z-70 origin-top-left">
    <header
      inert={!visible}
      className={`relative flex items-center justify-between gap-2 px-3 pt-3 transition duration-500 sm:px-5 ${shown ? "" : "-translate-y-16 opacity-0"}`}
    >
      <motion.div className="absolute top-0 left-0 h-[3px] bg-accent" style={{ width }} />

      <button
        ref={lens}
        type="button"
        aria-label={t.home}
        onClick={() => {
          setAim(null);
          goTo("top");
        }}
        className={`${pill} group gap-2 p-1.5 sm:pr-4`}
      >
        <Avatar className="size-8" />
        <span className="hidden text-[15px] font-semibold sm:inline">{site.name}</span>
      </button>

      <div className="relative z-1 flex gap-2 lg:absolute lg:left-1/2 lg:-translate-x-1/2">
        <nav ref={lens} data-words={words} onPointerLeave={() => setOver(null)} className={`nav ${pill} relative isolate p-1`}>
          {/* One mark slides from place to place. The icons are all as wide as it is. */}
          <motion.span
            aria-hidden
            initial={false}
            animate={{ x: `${Math.max(0, at) * 100}%`, opacity: words ? 0 : 1 }}
            transition={{ ...glide, opacity: { duration: 0.2, delay: words ? 0 : 0.12 } }}
            className="absolute left-1 -z-1 h-9 w-10 sm:w-12"
          >
            <span ref={mark} className="block size-full rounded-full bg-ink/10" />
          </motion.span>
          <AnimatePresence>
            {over && (
              <motion.span
                aria-hidden
                initial={{ ...over, opacity: 0 }}
                animate={{ ...over, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ ...glide, opacity: { duration: 0.15 } }}
                className="absolute left-0 -z-1 h-9 rounded-full bg-ink/5"
              />
            )}
          </AnimatePresence>
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={active === id ? "true" : undefined}
              aria-label={label}
              title={label}
              onClick={() => {
                if (id !== place) setAim(id);
                goTo(id);
              }}
              onPointerEnter={({ pointerType, currentTarget: tab }) =>
                pointerType === "mouse" && setOver({ x: tab.offsetLeft, width: tab.offsetWidth })
              }
              className="nav-tab grid h-9 place-items-center rounded-full"
            >
              <span aria-hidden className="nav-word text-sm font-medium">
                <span>{label}</span>
              </span>
              <Icon className="nav-icon size-[18px]" strokeWidth={1.9} />
            </button>
          ))}
        </nav>
        <MusicIsland visible={visible} />
      </div>

      <div ref={lens} className={`${pill} gap-1 p-1 lg:pl-4`}>
        <time className="hidden pr-1 text-sm tabular-nums lg:inline">
          {now &&
            new Intl.DateTimeFormat(lang, {
              weekday: "short",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              hourCycle: "h23",
            }).format(now)}
        </time>
        <button
          type="button"
          role="switch"
          aria-checked={dark}
          aria-label={t.dark}
          onClick={toggleDark}
          className="theme grid size-9 place-items-center rounded-full text-[#964c00] transition-colors *:col-start-1 *:row-start-1 hover:bg-ink/10 dark:text-[#ffd479]"
        >
          <Sun className="size-[18px] fill-current" />
          <Moon className="size-[18px] fill-current" />
        </button>
        <div className="flex rounded-full bg-ink/8 p-0.5 text-xs font-semibold">
          {langs.map((l) => (
            <Link
              key={l}
              href={path.replace(/^\/[^/]+/, `/${l}`)}
              scroll={false}
              hrefLang={l}
              aria-current={l === lang ? "true" : undefined}
              className="grid h-8 min-w-8 place-items-center rounded-full uppercase transition-colors aria-[current=true]:bg-panel aria-[current=true]:shadow-sm max-sm:aria-[current=true]:hidden"
            >
              {l}
            </Link>
          ))}
        </div>
      </div>
    </header>
    </motion.div>
  );
}

/** The thinking face, which smiles when its `group` is hovered. */
export function Avatar({ className = "", happy = false }: { className?: string; happy?: boolean }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-full ${className}`}>
      <Image src={site.photo} alt="" fill sizes="160px" loading="eager" />
      <Image
        src={site.smile}
        alt=""
        fill
        sizes="160px"
        className={`transition-opacity duration-300 group-hover:opacity-100 ${happy ? "" : "opacity-0"}`}
      />
    </span>
  );
}

export function Disc({
  index,
  on,
  className,
}: {
  index: number;
  on: boolean;
  className?: string;
}) {
  return (
    <span
      className={`disc block shrink-0 ${className}`}
      data-on={on}
      style={{ "--cover": `url("${tracks[index].cover}")` } as React.CSSProperties}
    />
  );
}
