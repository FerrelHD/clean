"use client";

import { FastForward, Pause, Play, Rewind } from "lucide-react";
import { useEffect, useState } from "react";
import { tracks } from "@/lib/music";
import { Disc } from "../menu-bar";
import { useOS } from "../os-provider";
import { AppWindow } from "./window";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function Music() {
  const { t, music } = useOS();
  const track = tracks[music.index];
  const [at, setAt] = useState(() => music.elapsed());
  useEffect(() => {
    const id = setInterval(() => setAt(music.elapsed()), 250);
    return () => clearInterval(id);
  }, [music]);
  const total = music.length();
  const Icon = music.playing ? Pause : Play;
  const facts = [
    [t.track.artist, track.artist],
    [t.track.album, track.album],
    [t.track.year, String(track.year)],
  ];
  const control = "grid size-11 place-items-center rounded-full transition-colors hover:bg-ink/8";
  return (
    <AppWindow title={t.music}>
      <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-clip px-5 pb-5 sm:px-8">
        <h3 className="max-w-xl text-3xl leading-tight font-semibold tracking-tight">{track.title}</h3>
        <dl className="mt-3 w-full max-w-72 text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-t border-line py-2">
              <dt className="text-soft">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="max-w-72 border-t border-line pt-2 text-xs text-soft">
          {t.preview}{" "}
          <a
            href={track.link}
            target="_blank"
            rel="noopener"
            data-cursor={t.cursor.open}
            className="relative font-medium text-accent-ink after:absolute after:-inset-2 hover:underline"
          >
            {t.fullSong}
          </a>
        </p>

        <div className="flex min-h-44 flex-1 items-center justify-center gap-2.5 py-5 sm:gap-6">
          {tracks.map((other, i) => (
            <button
              key={other.title}
              type="button"
              data-cursor={i === music.index && music.playing ? t.cursor.pause : t.cursor.play}
              onClick={() => music.select(i)}
              aria-label={`${i === music.index && music.playing ? t.pause : t.play}: ${other.title}`}
              className={`shrink-0 rounded-full transition-all duration-500 ${i === music.index ? "size-32 sm:size-48" : "size-14 opacity-75 hover:opacity-100 sm:size-26"}`}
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
