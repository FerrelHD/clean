"use client";

import { MotionConfig } from "motion/react";
import { useLayoutEffect } from "react";
import { shell } from "@/lib/timeline";
import { useRehearsal } from "@/lib/use-rehearsal";
import { useWide } from "@/lib/use-wide";
import { ClosingChat } from "./closing-chat";
import { Desktop } from "./desktop";
import { Avatar, MenuBar } from "./menu-bar";
import { DeskWallpaper, Opening, useBeat } from "./opening";
import { useOS } from "./os-provider";
import { PointerLabel } from "./pointer-label";
import { ProjectGhost } from "./project-window";
import { WindowMorph } from "./window-morph";

export function Home() {
  const { t } = useOS();
  const beat = useBeat();
  const wide = useWide();
  useRehearsal(beat);
  // The page works from here on, so the loading screen may go. The layout's script holds it.
  useLayoutEffect(() => document.documentElement.classList.remove("hold"), []);
  return (
    <MotionConfig reducedMotion="user">
      <DeskWallpaper beat={beat} />
      <MenuBar />
      <main>
        <h1 className="sr-only">{t.heading}</h1>
        <div className="shell" style={{ "--shell": shell } as React.CSSProperties}>
          <Opening beat={beat} />
          <Desktop beat={beat} />
          <ClosingChat beat={beat} />
          {wide && <WindowMorph beat={beat} />}
        </div>
      </main>
      <div
        aria-hidden
        className="boot pointer-events-none fixed inset-0 z-55 grid place-items-center"
      >
        <Avatar className="size-44 rounded-[26%]! shadow-xl" />
      </div>
      <ProjectGhost />
      <PointerLabel />
    </MotionConfig>
  );
}
