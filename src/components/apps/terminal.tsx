"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logos } from "@/data/logos";
import { projectLine, projects } from "@/data/projects";
import { site, stack } from "@/data/site";
import { useOS } from "../os-provider";
import { AppWindow } from "./window";

const offered = (name: string) => name !== "deck" || site.deck;
const chips = ["work", "stack", "contact", "deck", "play", "dark", "help"].filter(offered);

const text = {
  en: {
    intro: "In a hurry? Type a command, or press one below.",
    unknown: (c: string) => `command not found: ${c}. Try "help".`,
    missing: "Which one? Type \"work\" to see the names.",
    help: [
      ["work", "list every project"],
      ["open <name>", "open a project"],
      ["stack", "what I build with"],
      ["contact", "where to find me"],
      ["deck", "open my portfolio deck"],
      ["play", "play or pause the music"],
      ["dark", "switch the theme"],
      ["clear", "clean up"],
    ],
  },
  id: {
    intro: "Lagi buru-buru? Ketik perintah, atau tekan salah satu di bawah.",
    unknown: (c: string) => `perintah tidak ditemukan: ${c}. Coba "help".`,
    missing: "Yang mana? Ketik \"work\" untuk melihat namanya.",
    help: [
      ["work", "daftar semua proyek"],
      ["open <nama>", "buka satu proyek"],
      ["stack", "alat yang aku pakai"],
      ["contact", "cara menghubungiku"],
      ["deck", "buka portfolio deck"],
      ["play", "putar atau jeda musik"],
      ["dark", "ganti tema"],
      ["clear", "bersihkan layar"],
    ],
  },
};

const table = (rows: string[][]) => {
  const width = Math.max(...rows.map((r) => r[0].length)) + 2;
  return rows.map(([a, b]) => a.padEnd(width) + b).join("\n");
};

export function Terminal() {
  const { t, lang, music, toggleDark } = useOS();
  const router = useRouter();
  const [log, setLog] = useState<{ input: string; output: string }[]>([]);
  const [input, setInput] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const copy = text[lang];
  useEffect(() => {
    // Newer browsers return a promise here, which must not become the effect's cleanup.
    end.current?.scrollIntoView({ block: "nearest" });
  }, [log]);

  const run = (raw: string) => {
    const [name = "", ...rest] = raw.trim().toLowerCase().split(/\s+/);
    setInput("");
    if (name === "clear") return setLog([]);
    let output = "";
    if (name === "help") output = table(copy.help.filter(([command]) => offered(command)));
    else if (name === "work") output = table(projects.map((p) => [p.slug, projectLine(p, lang)]));
    else if (name === "stack") output = table(stack.map((s) => [logos[s.id].name, s.use[lang]]));
    else if (name === "contact")
      output = table([
        ["email", site.email],
        ["github", site.github],
        ["linkedin", site.linkedin],
      ]);
    else if (name === "deck" && site.deck) {
      window.open(site.deck, "_blank", "noopener");
      output = site.deck;
    } else if (name === "play") {
      music.toggle();
      output = music.playing ? t.pause : t.play;
    } else if (name === "dark") {
      toggleDark();
      output = "ok";
    } else if (name === "open") {
      const wanted = rest.join("-");
      const found = wanted && projects.find((p) => p.slug.includes(wanted));
      if (found) router.push(`/${lang}/work/${found.slug}`, { scroll: false });
      output = found ? found.title : copy.missing;
    } else if (name) output = copy.unknown(name);
    setLog((l) => [...l, { input: raw, output }]);
  };

  const prompt = (
    <span className="shrink-0">
      <span className="text-[#5fe07a]">guest@ferrel</span> <span className="text-[#7ab8ff]">~</span> %
    </span>
  );
  return (
    <AppWindow title={t.terminal} className="bg-[#1c1c1f]! text-[#f0f0f2]">
      <div
        className="min-h-0 flex-1 overflow-y-auto px-5 pb-3 font-mono text-[13px] leading-relaxed"
        role="log"
      >
        <p className="mb-2 text-[#b5b5bd]">{copy.intro}</p>
        {log.map((entry, i) => (
          <div key={i} className="mb-2">
            <p className="flex gap-2">
              {prompt} {entry.input}
            </p>
            <pre className="font-mono break-words whitespace-pre-wrap text-[#d5d5da]">{entry.output}</pre>
          </div>
        ))}
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(input);
          }}
        >
          {prompt}
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label={t.terminal}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-base text-inherit caret-[#5fe07a] outline-none sm:text-[13px]"
          />
        </form>
        <div ref={end} />
      </div>
      <div className="flex shrink-0 flex-wrap gap-2 p-4 pt-2 font-mono text-xs">
        {chips.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => run(c)}
            className="h-9 rounded-full bg-white/12 px-3.5 transition-colors hover:bg-white/20"
          >
            {c}
          </button>
        ))}
      </div>
    </AppWindow>
  );
}
