"use client";

import { ArrowUp } from "lucide-react";
import { motion, useMotionValueEvent, type MotionValue } from "motion/react";
import { useRef, useState } from "react";
import { site } from "@/data/site";
import type { Dict } from "@/lib/i18n";
import { cues } from "@/lib/timeline";
import { useCue } from "@/lib/use-cue";
import { Contact } from "./contact";
import { useOS } from "./os-provider";

type Action = "deck" | "work" | "mail";
type Message = { me?: boolean; text: string; action?: Action; original?: string };

/** Simple keyword replies. Anything it doesn't know is offered as an email instead. */
function answer(text: string, r: Dict["replies"]): Message {
  const has = (...words: string[]) => new RegExp(`\\b(${words.join("|")})`, "i").test(text);
  if (has("deck", "cv", "resume", "pdf")) return { text: r.deckReply, action: "deck" };
  if (has("hire", "job", "freelance", "intern", "kerja", "magang", "loker", "rekrut"))
    return { text: r.hire, action: "mail", original: text };
  if (has("work", "project", "portfolio", "portofolio", "karya", "proyek"))
    return { text: r.work, action: "work" };
  if (has("stack", "tech", "tool", "react", "laravel", "teknologi", "bahasa")) return { text: r.stack };
  if (has("hi\\b", "hey", "hello", "halo", "hai", "hei", "hola")) return { text: r.hello };
  return { text: r.fallback, action: "mail", original: text };
}

/**
 * On large screens it is pinned where the desktop was. The window becomes its last bubble,
 * see window-morph.tsx, and the rest comes in around it. `--v` runs from 0 to 1.
 */
export function ClosingChat({ beat }: { beat: MotionValue<number> }) {
  const { t, goTo } = useOS();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useMotionValueEvent(beat, "change", (b) => setOn(b >= cues.chat));
  const paper = useCue(beat, cues.chat, { delay: 0.12, duration: 0.5, bounce: 0 });
  const head = useCue(beat, cues.chat, { delay: 0.62 });
  const first = useCue(beat, cues.chat, { delay: 0.78, bounce: 0.3 });
  const rest = useCue(beat, cues.chat, { delay: 1.05 });
  const v = (value: MotionValue<number>) => ({ "--v": value }) as React.CSSProperties;

  const send = (text: string) => {
    if (!text.trim()) return;
    setDraft("");
    setMessages((m) => [...m, { me: true, text }, answer(text, t.replies)]);
    requestAnimationFrame(() =>
      list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }),
    );
  };

  const chip =
    "inline-flex h-11 items-center rounded-full bg-bubble px-5 text-base font-medium text-accent-ink transition-colors hover:bg-accent hover:text-white";
  const links = [
    ["GitHub", site.github],
    ["LinkedIn", site.linkedin],
    ["Email", `mailto:${site.email}`],
  ];

  const action = (m: Message) => {
    if (m.action === "work")
      return (
        <button type="button" onClick={() => goTo("work")} className={chip}>
          {t.replies.openWork}
        </button>
      );
    if (m.action === "deck")
      return (
        <a href={site.deck} target="_blank" rel="noopener" className={chip}>
          {t.replies.openDeck}
        </a>
      );
    if (m.action === "mail")
      return (
        <a href={`mailto:${site.email}?body=${encodeURIComponent(m.original ?? "")}`} className={chip}>
          {t.replies.mail}
        </a>
      );
  };

  return (
    <section
      id="chat"
      data-scene
      data-on={on}
      className="closing relative z-10 flex min-h-svh flex-col px-5 pt-24 pb-6"
    >
      <motion.div
        style={v(paper)}
        className="closing-paper absolute inset-0 -z-1 bg-linear-to-b from-(--bg-top) to-bg"
      />
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
        <motion.div style={v(head)} className="closing-pop">
          <Contact label={t.online} happy />
        </motion.div>
        <div
          ref={list}
          role="log"
          tabIndex={0}
          aria-label={t.nav.chat}
          className="mt-8 max-h-[52svh] flex-1 space-y-2.5 overflow-y-auto px-2 pb-4 text-lg sm:text-xl"
        >
          <motion.p style={v(first)} className="closing-pop bubble origin-bottom-left">
            {t.done}
          </motion.p>
          <p className="closing-bubble bubble" data-slot="bubble" data-tail>
            {t.anything}
          </p>
          <motion.div style={v(rest)} className="closing-pop flex origin-top-left flex-wrap gap-2 pt-1 pb-2">
            <button type="button" onClick={() => send(t.replies.deck)} className={chip}>
              {t.replies.deck}
            </button>
            {links.map(([label, href]) => (
              <a key={label} href={href} target="_blank" rel="noopener" className={chip}>
                {label}
              </a>
            ))}
          </motion.div>
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", bounce: 0.3, duration: 0.4, delay: m.me ? 0 : 0.35 }}
              style={{ originX: m.me ? 1 : 0, originY: 1 }}
              className="space-y-2"
            >
              <p className="bubble break-words" data-me={m.me} data-tail>
                {m.text}
              </p>
              {action(m)}
            </motion.div>
          ))}
        </div>
        <motion.form
          style={v(rest)}
          className="closing-rise mt-4 flex items-center gap-2 rounded-full bg-panel p-1.5 pl-5 shadow-[0_0_0_1px_var(--line),0_8px_24px_-12px_rgb(0_0_0/.25)] focus-within:outline-2 focus-within:outline-accent"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t.type}
            aria-label={t.type}
            className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-soft"
          />
          <button
            type="submit"
            aria-label={t.send}
            disabled={!draft.trim()}
            className="grid size-11 place-items-center rounded-full bg-accent text-white transition-opacity disabled:opacity-35"
          >
            <ArrowUp className="size-5" />
          </button>
        </motion.form>
        <motion.p style={v(rest)} className="closing-rise mt-6 text-center text-sm text-soft">
          © 2026 {site.fullName}
        </motion.p>
      </div>
    </section>
  );
}
