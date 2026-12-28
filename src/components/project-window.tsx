"use client";

import { Folder, X } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { beatSize, STAGE_BEATS } from "@/lib/timeline";
import { TrafficLights } from "./icons";
import { scrollToPlace, useOS } from "./os-provider";

/** A project opens as a window over the desktop but keeps its own URL. */
export function ProjectWindow({ title, children }: { title: string; children: React.ReactNode }) {
  const { t, lang } = useOS();
  const router = useRouter();
  const body = useRef<HTMLDivElement>(null);
  const close = useCallback(() => router.push(`/${lang}`, { scroll: false }), [router, lang]);

  // Opened straight from a link: put the desktop, not the lock screen, behind the window.
  useLayoutEffect(() => {
    if (window.scrollY < (STAGE_BEATS - 0.1) * beatSize()) scrollToPlace("work", false);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    root.style.overflow = "hidden";
    body.current?.focus({ preventScroll: true });
    window.addEventListener("keydown", key);
    return () => {
      root.style.overflow = "";
      window.removeEventListener("keydown", key);
    };
  }, [close]);

  return (
    <motion.article
      role="dialog"
      aria-modal="true"
      aria-label={title}
      initial={{ y: 40, scale: 0.96 }}
      animate={{ y: 0, scale: 1 }}
      transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
      className="fixed inset-x-2 top-17 bottom-2 z-60 flex flex-col overflow-hidden rounded-3xl bg-panel shadow-window sm:inset-x-3 sm:bottom-3"
    >
      <header className="flex h-14 shrink-0 items-center gap-4 border-b border-line px-5">
        <TrafficLights onClose={close} label={t.close} />
        <button
          type="button"
          onClick={close}
          className="flex h-10 items-center gap-2 text-sm font-semibold hover:text-accent-ink"
        >
          <Folder className="size-4" /> {t.folder}
        </button>
        <span className="flex min-w-0 items-center rounded-full bg-chip pl-4 text-sm font-medium">
          <span className="truncate">{title}</span>
          <button type="button" aria-label={t.close} onClick={close} className="grid size-9 place-items-center">
            <X className="size-3.5" />
          </button>
        </span>
      </header>
      <div ref={body} tabIndex={-1} className="flex-1 overflow-y-auto overscroll-contain outline-none">
        {children}
      </div>
    </motion.article>
  );
}
