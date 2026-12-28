"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { notes } from "@/data/site";
import { useOS } from "../os-provider";
import { AppWindow } from "./window";

const paper = ["bg-[#ffd0e4]", "bg-[#cfe6ff]", "bg-[#fff0a3]", "bg-[#d2f2cd]"];

export function Notes() {
  const { t, lang } = useOS();
  const [added, setAdded] = useState<number[]>([]);
  const note = "aspect-square rounded-xl p-3.5 text-[#26262a] shadow-md sm:p-4";
  return (
    <AppWindow
      title={t.notes}
      action={
        <button
          type="button"
          aria-label={t.addNote}
          title={t.addNote}
          onClick={() => setAdded((a) => [...a, a.length])}
          className="grid size-9 place-items-center rounded-full hover:bg-ink/8"
        >
          <Plus className="size-5" />
        </button>
      }
    >
      <div className="grid flex-1 grid-cols-2 content-start gap-3 overflow-y-auto p-4 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] sm:p-6">
        {notes[lang].map((n, i) => (
          <article key={n.title} className={`${note} ${paper[i % paper.length]}`}>
            <h3 className="font-semibold">{n.title}</h3>
            <p className="mt-1.5 text-sm leading-snug">{n.body}</p>
          </article>
        ))}
        {added.map((i) => (
          <textarea
            key={i}
            autoFocus
            aria-label={t.newNote}
            placeholder={t.newNote}
            className={`${note} ${paper[(i + notes[lang].length) % paper.length]} resize-none text-base placeholder:text-black/55 sm:text-sm`}
          />
        ))}
      </div>
      <p className="p-4 text-center text-xs text-soft">{t.noteHint}</p>
    </AppWindow>
  );
}
