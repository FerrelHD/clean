"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { projects } from "@/data/projects";
import { useOS } from "../os-provider";
import { AppWindow } from "./window";

export function Photos() {
  const { t } = useOS();
  const [open, setOpen] = useState<number | null>(null);
  const move = (by: number) =>
    setOpen((i) => (i === null ? null : (i + by + projects.length) % projects.length));
  const photo = open === null ? null : projects[open];
  const arrow = "glass absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full shadow-md";

  if (photo)
    return (
      <AppWindow
        title={photo.title}
        action={
          <button
            type="button"
            onClick={() => setOpen(null)}
            className="h-9 rounded-full px-2 text-sm font-medium text-accent-ink"
          >
            {t.back}
          </button>
        }
      >
        <div className="relative min-h-0 flex-1 bg-side">
          <Image
            src={`/projects/${photo.slug}.webp`}
            alt={photo.title}
            fill
            sizes="(min-width: 1024px) 60vw, 95vw"
            className="object-contain p-4"
          />
          <button type="button" autoFocus aria-label={t.prev} onClick={() => move(-1)} className={`${arrow} left-3`}>
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" aria-label={t.next} onClick={() => move(1)} className={`${arrow} right-3`}>
            <ChevronRight className="size-5" />
          </button>
        </div>
      </AppWindow>
    );

  return (
    <AppWindow title={t.photos}>
      <div className="flex-1 overflow-y-auto px-4 pb-5">
        <p className="pb-3 text-center text-xs text-soft">{t.photosHint}</p>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:[&>*:nth-child(7n+1)]:col-span-2 sm:[&>*:nth-child(7n+1)]:row-span-2">
          {projects.map((p, i) => (
            <button
              key={p.slug}
              type="button"
              aria-label={p.title}
              data-cursor={t.cursor.view}
              onClick={() => setOpen(i)}
              className="relative aspect-[4/3] overflow-hidden rounded-lg bg-side"
            >
              <Image
                src={`/projects/${p.slug}.webp`}
                alt=""
                fill
                sizes="(min-width: 1024px) 28vw, 46vw"
                className="object-cover transition-transform duration-500 hover:scale-105"
              />
            </button>
          ))}
        </div>
      </div>
    </AppWindow>
  );
}
