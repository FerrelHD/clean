"use client";

import { MotionConfig } from "motion/react";
import { deskTop, paces, shell } from "@/lib/timeline";
import { useRehearsal } from "@/lib/use-rehearsal";
import { useWide } from "@/lib/use-wide";
import { Boot } from "./boot";
import { ClosingChat } from "./closing-chat";
import { Desktop } from "./desktop";
import { usePacedBeats } from "./folder";
import { MenuBar } from "./menu-bar";
import { DeskWallpaper, Opening, useBeat } from "./opening";
import { useOS } from "./os-provider";
import { PointerLabel } from "./pointer-label";
import { ProjectGhost } from "./project-window";
import { WindowMorph } from "./window-morph";

export function Home() {
  const { t, phase } = useOS();
  const scroll = useBeat();
  const [beat, folderBeat] = usePacedBeats(scroll, useWide());
  useRehearsal(scroll, phase);
  return (
    <MotionConfig reducedMotion="user">
      {/* First, or a slow connection shows the page before the screen that is to cover it. */}
      <Boot />
      <DeskWallpaper beat={beat} folderBeat={folderBeat} />
      <MenuBar />
      <main>
        <h1 className="sr-only">{t.heading}</h1>
        <div className="shell" style={{ ...paces, "--shell": shell, "--desk-top": deskTop } as React.CSSProperties}>
          <Opening beat={beat} folderBeat={folderBeat} />
          <Desktop beat={beat} />
          <ClosingChat beat={beat} />
          <WindowMorph beat={beat} folderBeat={folderBeat} />
        </div>
      </main>
      <ProjectGhost />
      <PointerLabel />
    </MotionConfig>
  );
}
