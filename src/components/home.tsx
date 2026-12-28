"use client";

import { MotionConfig } from "motion/react";
import { shell } from "@/lib/timeline";
import { ClosingChat } from "./closing-chat";
import { Desktop } from "./desktop";
import { Avatar, MenuBar } from "./menu-bar";
import { Opening, useBeat, Wallpaper } from "./opening";
import { useOS } from "./os-provider";
import { PointerTag } from "./pointer-tag";

export function Home() {
  const { t } = useOS();
  const beat = useBeat();
  return (
    <MotionConfig reducedMotion="user">
      <Wallpaper beat={beat} />
      <MenuBar />
      <main>
        <h1 className="sr-only">{t.heading}</h1>
        <div className="shell" style={{ "--shell": shell } as React.CSSProperties}>
          <Opening beat={beat} />
          <Desktop beat={beat} />
        </div>
        <ClosingChat />
      </main>
      <div
        aria-hidden
        className="boot pointer-events-none fixed inset-0 z-55 grid place-items-center bg-bg"
      >
        <Avatar className="size-44 rounded-[26%]! shadow-xl" />
      </div>
      <PointerTag />
    </MotionConfig>
  );
}
