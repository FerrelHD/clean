import type { MotionValue } from "motion/react";
import { useEffect, useRef } from "react";
import type { Phase } from "@/components/os-provider";
import { afterBoot, bootLeft } from "./timeline";

const FRAMES = 4; // how long each scene stays on, enough for the graphics card to draw it once
const AGAIN = 1200; // ms until the second round, by when the pictures have loaded too

/**
 * Puts everything back before the scene is let go. What is skipped while hidden keeps the look it
 * had last, so all layers of a travelling shape would flash up on its first trip.
 */
const release = (scene?: HTMLElement) => {
  if (!scene?.dataset.rehearse) return;
  scene.dataset.rehearse = "done";
  void scene.offsetHeight; // has the browser work out the styles now
  delete scene.dataset.rehearse;
};

/**
 * The first time a kind of shadow, gradient or blur is drawn, the graphics card has to prepare
 * for it, which can hold up the page for a quarter of a second. So every `data-scene` is drawn
 * ahead of time, too faint to see, while nothing moves: on the lock screen, or else in the hero.
 * See globals.css.
 */
export function useRehearsal(beat: MotionValue<number>, phase: Phase) {
  const rounds = useRef(2);
  useEffect(() => {
    if (!rounds.current || (phase !== "lock" && phase !== "hero")) return;
    const scenes = [...document.querySelectorAll<HTMLElement>("[data-scene]")];
    let id = 0;
    let frame = 0;
    let again = 0;
    const stop = () => {
      cancelAnimationFrame(id);
      clearTimeout(again);
      scenes.forEach(release);
    };
    const next = () => {
      const at = Math.floor(frame / FRAMES);
      // Once the page moves, the scenes are needed for real.
      if (beat.get() > 0) return stop();
      if (at >= scenes.length) {
        stop();
        frame = 0;
        if (--rounds.current) again = window.setTimeout(next, AGAIN);
        return;
      }
      if (frame % FRAMES === 0) {
        release(scenes[at - 1]);
        scenes[at].dataset.rehearse = "on";
      }
      frame++;
      id = requestAnimationFrame(next);
    };
    const start = () => {
      id = requestAnimationFrame(next);
    };
    // Coming from the lock screen, the hero is busy making its entrance.
    const late = phase === "hero" && !bootLeft() ? window.setTimeout(start, 3200) : 0;
    const cancel = late ? () => clearTimeout(late) : afterBoot(1.3, start);
    const unwatch = beat.on("change", (b) => b > 0 && stop());
    return () => {
      unwatch();
      cancel();
      stop();
    };
  }, [beat, phase]);
}
