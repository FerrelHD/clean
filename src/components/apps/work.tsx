"use client";

import { AppWindow as WindowIcon, Boxes, BrainCircuit, LayoutGrid, Search, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { kinds, projectLine, projects, type Kind } from "@/data/projects";
import { TrafficLights } from "../icons";
import { useOS } from "../os-provider";

const icons = {
  all: LayoutGrid,
  web: WindowIcon,
  creative: Sparkles,
  ml: BrainCircuit,
  games: Boxes,
};

export function Work() {
  const { t, lang } = useOS();
  const [kind, setKind] = useState<Kind | "all">("all");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = projects.filter(
    (p) =>
      (kind === "all" || p.kind === kind) &&
      `${p.title} ${projectLine(p, lang)} ${p.tech.join(" ")} ${p.year}`.toLowerCase().includes(q),
  );
  const label = (k: Kind | "all") => (k === "all" ? t.all : t.kinds[k]);

  return (
    <section
      aria-label={t.folder}
      className="overflow-hidden rounded-3xl bg-panel shadow-window lg:flex lg:h-full"
    >
      <aside className="lg:m-2 lg:w-52 lg:shrink-0 lg:rounded-2xl lg:bg-side lg:p-3 lg:shadow-[inset_0_0_0_1px_var(--line)]">
        <div className="hidden px-2 pt-2 pb-5 lg:block">
          <TrafficLights />
        </div>
        <h2 className="px-4 pt-4 text-2xl font-semibold lg:hidden">{t.folder}</h2>
        <div className="flex gap-1 overflow-x-auto p-3 [scrollbar-width:none] lg:flex-col lg:p-0">
          {(["all", ...kinds] as const).map((k) => {
            const Icon = icons[k];
            const count = k === "all" ? projects.length : projects.filter((p) => p.kind === k).length;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className="flex h-10 shrink-0 items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium transition-colors hover:bg-ink/5 aria-pressed:bg-accent aria-pressed:text-white lg:h-9"
              >
                <Icon className={`size-4 ${kind === k ? "" : "text-accent-ink"}`} />
                {label(k)}
                <span className="ml-auto text-xs tabular-nums opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-3 px-4 lg:h-16 lg:shrink-0">
          <h2 className="hidden text-base font-semibold lg:block">{label(kind)}</h2>
          <label className="flex h-11 w-full items-center gap-2 rounded-full bg-side px-4 shadow-[inset_0_0_0_1px_var(--line)] focus-within:outline-2 focus-within:outline-accent lg:h-9 lg:w-56">
            <Search className="size-4 shrink-0 text-soft" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search}
              aria-label={t.search}
              className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-soft lg:text-sm"
            />
          </label>
        </div>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 p-4 lg:min-h-0 lg:flex-1 lg:grid-cols-3 lg:content-start lg:gap-x-5 lg:overflow-y-auto lg:pt-1">
          {shown.map((p, i) => (
            <li key={p.slug} data-project={p.slug} className="project-item">
              <Link href={`/${lang}/work/${p.slug}`} scroll={false} data-cursor={t.cursor.view} className="group block rounded-2xl">
                <span className="block overflow-hidden rounded-2xl bg-side shadow-[0_0_0_1px_var(--line)]">
                  <Image
                    src={`/projects/${p.slug}.webp`}
                    alt=""
                    width={640}
                    height={400}
                    sizes="(min-width: 1024px) 24vw, 46vw"
                    loading={i < 6 ? "eager" : "lazy"}
                    className="aspect-[2/1] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </span>
                <h3 className="mt-2.5 text-[15px] leading-tight font-semibold group-hover:text-accent-ink">
                  {p.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-soft">{projectLine(p, lang)}</p>
                <p className="mt-2 flex flex-wrap gap-1.5 text-xs font-medium">
                  <span className="rounded-full bg-chip px-2.5 py-1">{t.kinds[p.kind]}</span>
                  <span className="rounded-full bg-chip px-2.5 py-1 tabular-nums max-sm:hidden">{p.year}</span>
                </p>
              </Link>
            </li>
          ))}
          {!shown.length && (
            <li role="status" className="col-span-full py-16 text-center text-soft">
              {t.noResults}
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}
