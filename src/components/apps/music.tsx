"use client";

import { FastForward, Pause, Play, Rewind } from "lucide-react";
import { useEffect, useState } from "react";
import { trackLength, tracks } from "@/lib/synth";
import { Disc } from "../menu-bar";
import { useOS } from "../os-provider";
import { AppWindow } from "./window";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function Music() {
  const { t, lang, music } = useOS();
  const track = tracks[music.index];
  const [at, setAt] = useState(() => music.elapsed());
  useEffect(() => {
    const id = setInterval(() => setAt(music.elapsed()), 250);
    return () => clearInterval(id);
  }, [music]);
  const total = trackLength(track);
  const Icon = music.playing ? Pause : Play;
  const facts = [
    [t.track.mood, track.mood[lang]],
    [t.track.tempo, `${track.bpm} BPM`],
    [t.track.made, "Web Audio API"],
  ];
  const control = "grid size-11 place-items-center rounded-full transition-colors hover:bg-ink/8";
  return (
    <AppWindow title={t.music}>
      <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-clip px-5 pb-5 sm:px-8">
        <h3 className="text-3xl font-semibold tracking-tight">{track.title}</h3>
        <dl className="mt-3 w-full max-w-72 text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-t border-line py-2">
              <dt className="text-soft">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="max-w-72 border-t border-line pt-2 text-xs text-soft">{t.synth}</p>

        <div className="flex min-h-44 flex-1 items-center justify-center gap-4 py-5 sm:gap-8">
          {tracks.map((other, i) => (
            <button
              key={other.title}
              type="button"
              onClick={() => music.select(i)}
              aria-label={`${i === music.index && music.playing ? t.pause : t.play}: ${other.title}`}
              className={`shrink-0 rounded-full transition-all duration-500 ${i === music.index ? "size-36 sm:size-52" : "size-20 opacity-75 hover:opacity-100 sm:size-32"}`}
            >
              <Disc index={i} on={music.playing && i === music.index} className="size-full" />
            </button>
          ))}
        </div>

        <div className="mx-auto flex w-full max-w-lg items-center gap-1 rounded-full bg-side py-1.5 pr-5 pl-2 text-xs text-soft tabular-nums shadow-[inset_0_0_0_1px_var(--line)]">
          <button type="button" aria-label={t.prev} onClick={() => music.skip(-1)} className={control}>
            <Rewind className="size-4 fill-ink text-ink" />
          </button>
          <button
            type="button"
            aria-label={music.playing ? t.pause : t.play}
            onClick={music.toggle}
            className={control}
          >
            <Icon className="size-5 fill-ink text-ink" />
          </button>
          <button type="button" aria-label={t.next} onClick={() => music.skip(1)} className={control}>
            <FastForward className="size-4 fill-ink text-ink" />
          </button>
          <span className="ml-1">{clock(at)}</span>
          <span className="mx-2 h-1 flex-1 overflow-hidden rounded-full bg-ink/15">
            <span
              className="block h-full rounded-full bg-accent"
              style={{ width: `${Math.min(100, (at / total) * 100)}%` }}
            />
          </span>
          <span>{clock(total)}</span>
        </div>
      </div>
    </AppWindow>
  );
}
