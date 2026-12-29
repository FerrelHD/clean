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
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Ambient blurred album glow behind the split Apple Music stage */}
        <div
          aria-hidden
          className="pointer-events-none absolute -inset-12 bg-cover bg-center opacity-16 blur-3xl saturate-150 transition-[background-image] duration-700 dark:opacity-26"
          style={{ backgroundImage: `url("${track.cover}")` }}
        />

        <div className="relative z-1 grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_17.5rem] lg:overflow-hidden">
          {/* Now Playing stage */}
          <div className="flex flex-col items-center justify-center px-6 py-5 text-center lg:min-h-0 lg:overflow-y-auto lg:px-8">
            <motion.div
              animate={{ scale: music.playing || calm ? 1 : 0.93 }}
              transition={calm ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 24 }}
              className="relative aspect-square w-44 shrink-0 overflow-hidden rounded-2xl bg-side shadow-[0_22px_50px_-14px_rgb(0_0_0/.42)] ring-1 ring-black/10 sm:w-52 lg:w-56 dark:ring-white/12"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={track.title}
                  initial={calm ? false : { opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={calm ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 bg-cover bg-center"
                  style={{ backgroundImage: `url("${track.cover}")` }}
                />
              </AnimatePresence>
            </motion.div>

            <div className="mt-5 max-w-md">
              <h3 className="text-xl leading-snug font-semibold tracking-tight sm:text-2xl">{track.title}</h3>
              <p className="mt-1 text-sm font-medium text-[#fa233b] sm:text-base">{track.artist}</p>
              <p className="mt-0.5 text-xs text-soft">
                {track.album} · <span className="tabular-nums">{track.year}</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-soft">
                <span className="rounded-full bg-ink/6 px-2.5 py-1 dark:bg-white/8">{t.preview}</span>
                <a
                  href={track.link}
                  target="_blank"
                  rel="noopener"
                  data-cursor={t.cursor.open}
                  className="inline-flex items-center gap-1 rounded-full bg-[#fa233b]/10 px-2.5 py-1 font-medium text-[#fa233b] transition-colors hover:bg-[#fa233b]/18"
                >
                  {t.fullSong}
                  <ArrowUpRight className="size-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Up Next sidebar */}
          <aside className="flex flex-col border-t border-line bg-side/55 backdrop-blur-md lg:min-h-0 lg:border-t-0 lg:border-l">
            <div className="flex shrink-0 items-center justify-between px-4 pt-3.5 pb-2 text-xs font-semibold tracking-wide text-soft uppercase">
              <span>{t.upNext}</span>
              <span className="tabular-nums">{tracks.length}</span>
            </div>
            <ul className="flex-1 space-y-1 overflow-y-auto px-2.5 pb-3 [scrollbar-width:none]">
              {tracks.map((item, i) => {
                const active = i === music.index;
                const spinning = active && music.playing;
                return (
                  <li key={item.title}>
                    <button
                      type="button"
                      onClick={() => music.select(i)}
                      data-cursor={spinning ? t.cursor.pause : t.cursor.play}
                      aria-current={active ? "true" : undefined}
                      className={`group flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors ${
                        active ? "bg-ink/8 dark:bg-white/10" : "hover:bg-ink/5 dark:hover:bg-white/6"
                      }`}
                    >
                      <span
                        className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-cover bg-center shadow-xs ring-1 ring-black/10 dark:ring-white/12"
                        style={{ backgroundImage: `url("${item.cover}")` }}
                      >
                        {active && (
                          <span className="grid size-full place-items-center bg-black/38">
                            {spinning ? (
                              <span className="flex h-3.5 items-end gap-[2px]" aria-hidden>
                                {[0, 1, 2].map((b) => (
                                  <motion.i
                                    key={b}
                                    className="block w-[2.5px] rounded-full bg-white"
                                    animate={
                                      calm
                                        ? { height: 8 }
                                        : { height: [4, 13 - b * 2, 5, 11 + b, 4] }
                                    }
                                    transition={{
                                      repeat: Infinity,
                                      duration: 0.9 + b * 0.14,
                                      ease: "easeInOut",
                                    }}
                                  />
                                ))}
                              </span>
                            ) : (
                              <Play className="size-3.5 fill-white text-white" />
                            )}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block truncate text-[13px] leading-tight font-semibold ${
                            active ? "text-[#fa233b]" : ""
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-soft">{item.artist}</span>
                      </span>
                      <span className="shrink-0 text-[11px] text-soft tabular-nums">{item.year}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>

        {/* Bottom macOS transport + scrubber + volume bar */}
        <div className="relative z-1 shrink-0 border-t border-line bg-panel/80 px-4 py-2.5 backdrop-blur-xl sm:px-6">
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
                className="grid size-10 place-items-center rounded-full bg-ink text-panel shadow-sm transition-transform hover:scale-105 active:scale-95"
              >
                <Icon className={`size-4.5 fill-current ${music.playing ? "" : "translate-x-[1px]"}`} />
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
