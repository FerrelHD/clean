"use client";

import { ArrowUpRight, FastForward, Pause, Play, Rewind, Volume2, VolumeX } from "lucide-react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { useRef } from "react";
import { tracks } from "@/lib/music";
import { useOS } from "../os-provider";
import { Seek } from "../seek";
import { AppWindow } from "./window";

export function Music() {
  const { t, music } = useOS();
  const calm = Boolean(useReducedMotionConfig());
  const track = tracks[music.index];
  const Icon = music.playing ? Pause : Play;
  const lastVolume = useRef(0.7);
  const toggleMute = () => {
    if (music.volume > 0) {
      lastVolume.current = music.volume;
      music.setVolume(0);
    } else {
      music.setVolume(lastVolume.current || 0.7);
    }
  };

  const control =
    "grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-ink/8 active:scale-95";

  return (
    <AppWindow title={t.music}>
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="@container min-h-0 flex-1 overflow-y-auto px-5 pb-5 lg:px-8">
          {/* The song that is on, laid out like an album page */}
          <div className="flex flex-col items-center gap-5 pt-2 text-center @lg:flex-row @lg:gap-7 @lg:text-left">
            <motion.div
              animate={{ scale: music.playing || calm ? 1 : 0.95 }}
              transition={calm ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 24 }}
              className="relative aspect-square w-44 shrink-0 overflow-hidden rounded-xl bg-side shadow-[0_14px_34px_-12px_rgb(0_0_0/.4)] ring-1 ring-black/10 @lg:w-[clamp(9rem,24svh,16rem)] dark:ring-white/12"
            >
              <AnimatePresence initial={false}>
                <motion.span
                  key={track.title}
                  initial={calm ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.28 }}
                  className="absolute inset-0 bg-cover bg-center"
                  style={{ backgroundImage: `url("${track.cover}")` }}
                />
              </AnimatePresence>
            </motion.div>
            <div className="min-w-0">
              <h3 className="text-2xl leading-tight font-bold tracking-tight text-balance">{track.title}</h3>
              <p className="mt-1 text-lg leading-snug text-music">{track.artist}</p>
              <p className="mt-1 text-xs text-soft">
                {track.album} · <span className="tabular-nums">{track.year}</span>
              </p>
              <a
                href={track.link}
                target="_blank"
                rel="noopener"
                data-cursor={t.cursor.open}
                className="mt-3 inline-flex h-8 items-center gap-1 rounded-full bg-music/10 px-3.5 text-xs font-semibold text-music transition-colors hover:bg-music/18"
              >
                {t.fullSong}
                <ArrowUpRight className="size-3.5" />
              </a>
            </div>
          </div>

          <ul className="mt-5">
            {tracks.map((item, i) => {
              const active = i === music.index;
              const playing = active && music.playing;
              const Sign = playing ? Pause : Play;
              return (
                <li key={item.title} className="border-t border-line last:border-b">
                  <button
                    type="button"
                    onClick={() => music.select(i)}
                    data-cursor={playing ? t.cursor.pause : t.cursor.play}
                    aria-current={active ? "true" : undefined}
                    className="group flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-ink/5"
                  >
                    <span
                      className="relative size-9 shrink-0 overflow-hidden rounded-md bg-side bg-cover bg-center ring-1 ring-black/10 dark:ring-white/12"
                      style={{ backgroundImage: `url("${item.cover}")` }}
                    >
                      <span
                        className={`grid size-full place-items-center bg-black/45 transition-opacity ${
                          active ? "" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                        }`}
                      >
                        <Sign className="size-3.5 fill-white text-white" />
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[13px] font-medium ${active ? "text-music" : ""}`}>
                        {item.title}
                      </span>
                      <span className="block truncate text-xs text-soft">{item.artist}</span>
                    </span>
                    <span className="hidden max-w-[34%] truncate text-xs text-soft @lg:block">{item.album}</span>
                    <span className="shrink-0 text-xs text-soft tabular-nums">{item.year}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-soft">{t.preview}</p>
        </div>

        <div className="shrink-0 border-t border-line px-4 py-2 sm:px-6">
          <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-3 gap-y-1 sm:flex-nowrap">
            <div className="flex items-center gap-0.5">
              <button type="button" aria-label={t.prev} onClick={() => music.skip(-1)} className={control}>
                <Rewind className="size-4 fill-current" />
              </button>
              <button
                type="button"
                aria-label={music.playing ? t.pause : t.play}
                data-cursor={music.playing ? t.cursor.pause : t.cursor.play}
                onClick={music.toggle}
                className={control}
              >
                <Icon className={`size-6 fill-current ${music.playing ? "" : "translate-x-[1px]"}`} />
              </button>
              <button type="button" aria-label={t.next} onClick={() => music.skip(1)} className={control}>
                <FastForward className="size-4 fill-current" />
              </button>
            </div>

            <Seek className="min-w-44 flex-1" />

            <div className="hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                aria-label={t.volume}
                onClick={toggleMute}
                className="grid size-8 place-items-center rounded-full text-soft transition-colors hover:bg-ink/8 hover:text-ink"
              >
                {music.volume === 0 ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={music.volume}
                aria-label={t.volume}
                onChange={(e) => music.setVolume(Number(e.target.value))}
                style={{ "--done": `${music.volume * 100}%` } as React.CSSProperties}
                className="seek h-8 w-20"
              />
            </div>
          </div>
        </div>
      </div>
    </AppWindow>
  );
}
