"use client";

import { ChevronRight } from "lucide-react";
import { logos, type LogoId } from "@/data/logos";
import { projects, uses } from "@/data/projects";
import { stack } from "@/data/site";
import { isWide } from "@/lib/is-wide";
import { scrollPage } from "@/lib/smooth-scroll";
import { LogoTile } from "../icons";
import { useOS } from "../os-provider";
import { WidgetWindow } from "./widget-window";

/** All I work with. Pressing one narrows the Work folder down to the projects that use it. */
export function Stack() {
  const { t, lang, tech, setTech, openApp, minimizeApp, closeApp } = useOS();
  const pick = (id: LogoId) => {
    setTech(tech === id ? null : id);
    closeApp();
    minimizeApp("experience"); // it may have been opened from there
    openApp("work");
    // On small screens the folder is further down. Its top goes right below the menu.
    const folder = document.querySelector("[data-slot=window]")!.getBoundingClientRect().top;
    if (!isWide()) scrollPage(scrollY + folder - 64, true);
  };
  return (
    <WidgetWindow id="stack" title={t.stack} onClose={closeApp}>
      <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 [scrollbar-width:none] lg:grid lg:auto-rows-min lg:grid-cols-2 lg:gap-x-4 lg:px-6">
        {stack.map((s) => {
          const count = projects.filter((p) => uses(p, s.id)).length;
          const inside = (
            <>
              <LogoTile id={s.id} className="size-10" />
              <span className="min-w-0 flex-1 text-[15px] leading-tight font-semibold">
                {logos[s.id].name}
                <span className="mt-0.5 block text-[13px] font-normal text-soft">
                  {s.use[lang]}
                  {count > 0 && ` · ${t.usedIn(count)}`}
                </span>
              </span>
            </>
          );
          return (
            <li key={s.id}>
              {count ? (
                <button
                  type="button"
                  aria-pressed={tech === s.id}
                  data-cursor={t.cursor.view}
                  onClick={() => pick(s.id)}
                  className="flex w-full items-center gap-3 rounded-2xl p-2 text-left -outline-offset-2 transition-colors hover:bg-ink/5 active:bg-ink/8 aria-pressed:bg-accent/12"
                >
                  {inside}
                  <ChevronRight className="size-4 text-soft" />
                </button>
              ) : (
                <span className="flex items-center gap-3 p-2">{inside}</span>
              )}
            </li>
          );
        })}
      </ul>
    </WidgetWindow>
  );
}
