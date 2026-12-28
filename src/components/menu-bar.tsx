"use client";

import { Folder, MessageCircle, Moon, Sun, UserRound } from "lucide-react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/data/site";
import { langs } from "@/lib/i18n";
import { tracks } from "@/lib/music";
import { beatSize, cues } from "@/lib/timeline";
import { isWide } from "@/lib/use-wide";
import { MusicIsland } from "./music-island";
import { useNow, useOS } from "./os-provider";

const pill =
  "glass flex h-11 items-center rounded-full shadow-[0_1px_2px_rgb(0_0_0/.06),0_6px_20px_-8px_rgb(0_0_0/.22)]";

export function MenuBar() {
  const { t, lang, dark, toggleDark, goTo, phase, device } = useOS();
  const path = usePathname();
  const now = useNow();
  const inProject = path !== `/${lang}`;
  const { scrollY, scrollYProgress } = useScroll();
  const [place, setPlace] = useState<"about" | "work" | "chat" | null>(null);
  const width = useTransform(scrollYProgress, (p) => `${p * 100}%`);

  // The first time, it waits until the headline has been told. Scrolling brings it in at once.
  const [introduced, setIntroduced] = useState(inProject);
  useMotionValueEvent(scrollY, "change", (y) => {
    const beat = y / beatSize();
    if (y > 0) setIntroduced(true);
    // Measuring the page on every scroll is slow, so only where the beats don't say it.
    const reached = () => (document.getElementById("chat")?.getBoundingClientRect().top ?? Infinity) < window.innerHeight / 2;
    if (isWide() ? beat >= cues.chat : beat > cues.open && reached()) setPlace("chat");
    else setPlace(beat >= cues.ask ? "work" : beat >= cues.intro ? "about" : null);
  });

  const visible = inProject || (phase === "hero" && !device);
  useEffect(() => {
    if (!visible || introduced) return;
    const id = setTimeout(() => setIntroduced(true), 1700);
    return () => clearTimeout(id);
  }, [visible, introduced]);
  const shown = visible && introduced;
  const active = inProject ? "work" : place;
  const tabs = [
    { id: "about", label: t.nav.about, Icon: UserRound },
    { id: "work", label: t.nav.work, Icon: Folder },
    { id: "chat", label: t.nav.chat, Icon: MessageCircle },
  ] as const;

  return (
    <header
      inert={!visible}
      className={`fixed inset-x-0 top-0 z-70 flex items-center justify-between gap-2 px-3 pt-3 transition duration-500 sm:px-5 ${shown ? "" : "-translate-y-16 opacity-0"}`}
    >
      <motion.div className="absolute top-0 left-0 h-[3px] bg-accent" style={{ width }} />

      <button
        type="button"
        aria-label={t.home}
        onClick={() => goTo("top")}
        className={`${pill} group gap-2 p-1.5 sm:pr-4`}
      >
        <Avatar className="size-8" />
        <span className="hidden text-[15px] font-semibold sm:inline">{site.name}</span>
      </button>

      <div className="relative z-1 flex gap-2 lg:absolute lg:left-1/2 lg:-translate-x-1/2">
        <nav data-words={!active} className={`nav ${pill} p-1`}>
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={active === id ? "true" : undefined}
              aria-label={label}
              title={label}
              onClick={() => goTo(id)}
              className="nav-tab grid h-9 place-items-center rounded-full transition-colors hover:bg-ink/5 aria-[current=true]:bg-ink/10"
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

      <div className={`${pill} gap-1 p-1 lg:pl-4`}>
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
          className="grid size-9 place-items-center rounded-full text-[#d97f00] transition-colors hover:bg-ink/10 dark:text-[#ffd479]"
        >
          <Sun className="size-[18px] fill-current dark:hidden" />
          <Moon className="hidden size-[18px] fill-current dark:block" />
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
