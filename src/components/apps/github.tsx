"use client";

import { ArrowUpRight } from "lucide-react";
import { projects, projectLine } from "@/data/projects";
import { site } from "@/data/site";
import { rhythm, WEEKS } from "@/lib/activity";
import { ActivityGraph, useActivity } from "../activity-graph";
import { brands } from "../icons";
import { useOS } from "../os-provider";
import { WidgetWindow } from "./widget-window";

/** The newest projects whose code is public. */
const latest = projects.filter((p) => p.github).slice(0, 6);

/** What I have been up to on GitHub: the last weeks, a few numbers about them and the latest code. */
export function Github() {
  const { t, lang } = useOS();
  const activity = useActivity();
  const a = t.replies.activity;
  const days = activity && rhythm(activity.levels);
  const numbers = [
    [activity?.total, a.total],
    [days?.active, a.active(days?.all ?? WEEKS * 7)],
    [days?.longest, a.longest],
  ];
  return (
    <WidgetWindow
      id="github"
      title="GitHub"
      footer={
        <>
          <span className="text-sm text-soft">{activity?.when}</span>
          <a
            href={site.github}
            target="_blank"
            rel="noopener"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-5 text-[15px] font-medium text-white transition-transform active:scale-97"
          >
            <svg viewBox="0 0 24 24" className="size-4.5" fill="currentColor" aria-hidden>
              <path d={brands.github} />
            </svg>
            {t.replies.open("GitHub")}
          </a>
        </>
      }
    >
      <div
        tabIndex={0}
        role="group"
        aria-label="GitHub"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 -outline-offset-2 [scrollbar-width:none] lg:px-8"
      >
        <div className="gap-10 lg:flex lg:items-center">
          <div className="lg:flex-[1.9]">
            <ActivityGraph activity={activity} className="block w-full text-soft" />
            <p className="days mt-2.5 flex items-center justify-end gap-1 text-xs text-soft" aria-hidden>
              <span className="mr-1">{a.less}</span>
              {[0, 1, 2, 3, 4].map((level) => (
                <i key={level} className="size-3 rounded-[3px]" style={{ background: `var(--day-${level})` }} />
              ))}
              <span className="ml-1">{a.more}</span>
            </p>
          </div>
          <dl className="mt-5 grid grid-cols-3 gap-3 lg:mt-0 lg:flex-1 lg:grid-cols-1 lg:gap-5">
            {numbers.map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse justify-end">
                <dt className="text-[13px] leading-tight text-soft">{label}</dt>
                <dd className="min-h-8 text-2xl font-semibold tracking-tight tabular-nums lg:min-h-9 lg:text-3xl">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <h3 className="mt-6 text-sm font-medium text-soft">{a.latest}</h3>
        <ul className="-mx-3 mt-1 lg:grid lg:grid-cols-2 lg:gap-x-4">
          {latest.map((p) => (
            <li key={p.slug}>
              <a
                href={p.github}
                target="_blank"
                rel="noopener"
                data-cursor={t.cursor.open}
                className="flex items-center gap-3 rounded-2xl p-3 -outline-offset-2 transition-colors hover:bg-ink/5 active:bg-ink/8"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">{p.title}</span>
                  <span className="block truncate text-[13px] text-soft">{projectLine(p, lang)}</span>
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-soft" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </WidgetWindow>
  );
}
