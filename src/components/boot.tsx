"use client";

import { useLayoutEffect, useRef } from "react";
import { preload } from "react-dom";
import { bootEnding, bootWait } from "@/lib/timeline";
import { useOS } from "./os-provider";

/** Bored, amazed, sad, angry, happy and thinking, side by side. The last two are the site's portraits. */
const strip = "/faces.webp";
const at = (face: number) => `${(face * -100) / 6}%`;

/**
 * The loading screen: the portrait runs through its moods until the page works, and ends on the one
 * in the notification. The white then clears to the lock screen, and flying-face.tsx takes the
 * portrait on from there. See `.boot` in globals.css.
 */
export function Boot() {
  preload(strip, { as: "image", fetchPriority: "high" });
  const { phase } = useOS();
  const root = useRef<HTMLDivElement>(null);

  // The page works from here on. The layout's script put it on "hold", and lifts that by itself
  // should this never run.
  useLayoutEffect(() => {
    const { classList } = document.documentElement;
    const el = root.current;
    const faces = el?.querySelector<HTMLElement>(".boot-faces");
    const held = classList.contains("hold");
    const length = el && held ? bootWait(el) * 1000 : 0;
    const ending = el && held ? bootEnding(el) : [];
    classList.remove("hold");
    if (el && faces && length) {
      const runs: Animation[] = [
        faces.animate(
          ending.map(({ face, from }) => ({
            translate: at(face),
            offset: Math.min(1, (from * 1000) / length),
            easing: "step-end",
          })),
          { duration: length, fill: "backwards" }, // or the last mood flashes before the first frame
        ),
        // What was on hold. The portrait's own entrance has started long ago.
        ...el.getAnimations({ subtree: true }).filter((run) => (run as CSSAnimation).animationName !== "boot-in"),
      ];
      // The picture draws nearer while the white clears.
      for (const layer of document.querySelectorAll(".lock > .wallpaper, .lock-figure"))
        runs.push(
          layer.animate(
            { scale: ["1.07", "1"] },
            { duration: 1300, delay: length + 100, fill: "backwards", easing: "cubic-bezier(.16,.8,.3,1)" },
          ),
        );
      // They would start with the next frame, which can take a while now. The portrait below takes
      // off on time, though, and there would be two of them.
      for (const run of runs) run.startTime = performance.now();
    }
  }, []);

  return (
    <div ref={root} aria-hidden data-plain={phase !== "lock"} className="boot pointer-events-none fixed inset-0 z-55 grid place-items-center">
      <div className="boot-face relative size-44 overflow-hidden rounded-[26%] shadow-xl">
        <div className="boot-faces" style={{ backgroundImage: `url(${strip})` }} />
      </div>
    </div>
  );
}
