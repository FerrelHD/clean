"use client";

import { FastForward, MoveDiagonal2, Pause, Play, Rewind } from "lucide-react";
import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { lens } from "@/lib/lens";
import { tracks } from "@/lib/music";
import { row, shade, useIsland } from "@/lib/use-island";
import { useOS } from "./os-provider";
import { Seek } from "./seek";

const WIDTH = 372;
const TURN = 100; // degrees a second

/**
 * The music pill in the menu bar. It is one shape: pressing it stretches the pill into a small
 * player, with the disc and the bars riding along to their new corners. `--p` runs from 0
 * (pill) to 1 (card), and the styles in globals.css place everything from it.
 */
export function MusicIsland({ visible }: { visible: boolean }) {
  const { t, music, atHome, goTo, openApp } = useOS();
  const calm = useReducedMotion();
  const { open, tap, show, hide, box } = useIsland(visible, WIDTH);
  const [used, setUsed] = useState(false);
  const track = tracks[music.index];

  const press = (act: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
    act();
    if (!calm) animate(e.currentTarget, { scale: [1, 0.87, 1.02, 1] }, { duration: 0.45, times: [0, 0.3, 0.8, 1] });
  };
  const Icon = music.playing ? Pause : Play;
  const key = "grid size-[50px] place-items-center rounded-full transition-colors hover:bg-ink/8";

  return (
    <motion.div {...box} className="island relative h-11 w-11 max-[359px]:hidden sm:w-[102px]">
      {open && <span className="island-away" onClick={hide} />}
      <span className="island-skin">
        <motion.span className="island-shade" variants={shade} />
        <span ref={lens} className="glass absolute inset-0 rounded-[inherit]" />
      </span>
      <button
        ref={tap}
        type="button"
        inert={open}
        aria-expanded={open}
        aria-label={`${t.music}: ${track.title}, ${track.artist}`}
        data-cursor={t.cursor.open}
        onClick={() => {
          setUsed(true);
          show();
        }}
        className="absolute inset-0 rounded-full"
      />
      <Spinner covers={used} />

      <div className="island-card" role="group" aria-label={t.music} inert={!open}>
        <motion.p variants={row(0)} className="absolute top-7 right-[66px] left-24">
          <b className="block truncate text-[17px] leading-[22px] font-semibold tracking-tight">
            {track.title}
          </b>
          <span className="block truncate text-[15px] leading-5 text-soft">{track.artist}</span>
        </motion.p>
        <motion.div variants={row(1)} className="absolute inset-x-3.5 top-[84px]">
          <Seek live={open} />
        </motion.div>
        <motion.div variants={row(2)} className="absolute inset-x-0 bottom-3 flex justify-center gap-6">
          <button type="button" aria-label={t.prev} onClick={press(() => music.skip(-1))} className={key}>
            <Rewind className="size-[25px] fill-current" />
          </button>
          <button
            data-first
            type="button"
            aria-label={music.playing ? t.pause : t.play}
            data-cursor={music.playing ? t.cursor.pause : t.cursor.play}
            onClick={press(music.toggle)}
            className={key}
          >
            <Icon className="size-[27px] fill-current" />
          </button>
          <button type="button" aria-label={t.next} onClick={press(() => music.skip(1))} className={key}>
            <FastForward className="size-[25px] fill-current" />
          </button>
          <button
            type="button"
            aria-label={t.openPlayer}
            data-cursor={t.cursor.open}
            onClick={() => {
              hide();
              if (atHome) goTo("work");
              openApp("music");
            }}
            className={`${key} absolute right-4 max-[389px]:right-2`}
          >
            <MoveDiagonal2 className="size-[18px] opacity-70" />
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}

/**
 * The disc and the bars. The disc picks up speed and coasts to a stop like a real one, and only
 * the cover turns: the light on it stays where it is.
 */
function Spinner({ covers }: { covers: boolean }) {
  const { music } = useOS();
  const calm = useReducedMotion();
  const face = useRef<HTMLSpanElement>(null);
  const bars = useRef<HTMLSpanElement>(null);
  const spin = useRef({ angle: 0, speed: 0, levels: [0.16, 0.16, 0.16, 0.16, 0.16] });

  useEffect(() => {
    const s = spin.current;
    const goals = s.levels.map(() => 0.16);
    let last = performance.now();
    let beat = 0;
    let id = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (now > beat) {
        beat = now + 130;
        // The middle bars reach higher, like a voice does.
        goals.forEach((_, i) => {
          goals[i] = music.playing ? 0.2 + Math.random() * (0.8 - Math.abs(i - 2) * 0.12) : 0.16;
        });
      }
      s.speed += ((music.playing ? TURN : 0) - s.speed) * (1 - Math.exp(-dt * 4));
      s.angle = (s.angle + s.speed * dt) % 360;
      s.levels = s.levels.map((v, i) => v + (goals[i] - v) * (1 - Math.exp(-dt * 13)));
      face.current!.style.rotate = `${s.angle}deg`;
      [...bars.current!.children].forEach((bar, i) => {
        (bar as HTMLElement).style.scale = `1 ${s.levels[i]}`;
      });
      if (music.playing || s.speed > 0.4) id = requestAnimationFrame(tick);
    };
    if (calm) {
      for (const bar of bars.current!.children) (bar as HTMLElement).style.scale = `1 ${music.playing ? 0.6 : 0.16}`;
    } else if (music.playing || s.speed > 0.4) id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [music.playing, calm]);

  return (
    <>
      <span className="island-disc" aria-hidden>
        <span ref={face} className="absolute inset-0 overflow-hidden rounded-full bg-[#dfe1e6]">
          {tracks.map(
            (track, i) =>
              (covers || i === music.index) && (
                <span
                  key={track.title}
                  className="absolute inset-0 bg-cover"
                  style={{ backgroundImage: `url("${track.cover}")`, opacity: i === music.index ? 1 : 0 }}
                />
              ),
          )}
        </span>
        <span className="island-light" />
      </span>
      <span ref={bars} className="island-bars" aria-hidden>
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
    </>
  );
}
