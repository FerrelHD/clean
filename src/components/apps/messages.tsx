"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import type { Dict } from "@/lib/i18n";
import { ReplyBubble, type Reply } from "../chat-replies";
import { Avatar } from "../menu-bar";
import { useOS } from "../os-provider";
import { AppWindow } from "./window";

type Entry = { me: true; text: string } | { me: false; reply: Reply };

const topics = ["github", "linkedin", "email"] as const;
type Topic = (typeof topics)[number];

const topicReply: Record<Topic, Reply> = {
  github: { kind: "card", to: "github" },
  linkedin: { kind: "card", to: "linkedin" },
  email: { kind: "mail" },
};

const topicLabel: Record<Topic, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  email: "Email",
};

function answer(asked: string, r: Dict["replies"]): Reply {
  const has = (...words: string[]) => new RegExp(`\\b(${words.join("|")})`, "i").test(asked);
  if (has("github", "repo")) return topicReply.github;
  if (has("linkedin")) return topicReply.linkedin;
  if (has("hire", "job", "freelance", "intern", "kerja", "magang", "loker", "rekrut"))
    return { kind: "text", text: r.hire, then: "mail", asked };
  if (has("email", "e-mail", "contact", "kontak")) return topicReply.email;
  if (has("work", "project", "portfolio", "portofolio", "karya", "proyek"))
    return { kind: "text", text: r.work, then: "work" };
  if (has("stack", "tech", "tool", "react", "laravel", "teknologi", "bahasa")) return { kind: "text", text: r.stack };
  if (has("hi\\b", "hey", "hello", "halo", "hai", "hei", "hola")) return { kind: "text", text: r.hello };
  return { kind: "text", text: r.fallback, then: "mail", asked };
}

export function Messages() {
  const { t } = useOS();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [left, setLeft] = useState<Topic[]>([...topics]);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [entries, typing]);

  const send = (text: string, reply: Reply) => {
    setEntries((prev) => [...prev, { me: true, text }]);
    const t1 = setTimeout(() => {
      timers.current.delete(t1);
      setTyping(true);
    }, 380);
    const t2 = setTimeout(() => {
      timers.current.delete(t2);
      setTyping(false);
      setEntries((prev) => [...prev, { me: false, reply }]);
    }, 1150);
    timers.current.add(t1);
    timers.current.add(t2);
  };

  const pickTopic = (topic: Topic) => {
    setLeft((prev) => prev.filter((x) => x !== topic));
    send(topicLabel[topic], topicReply[topic]);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    send(text, answer(text, t.replies));
  };

  return (
    <AppWindow title={t.nav.chat}>
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[14rem_minmax(0,1fr)]">
        {/* macOS Messages conversation sidebar */}
        <aside className="hidden flex-col border-r border-line bg-side/60 p-2.5 lg:flex">
          <div className="flex items-center gap-3 rounded-2xl bg-accent px-3 py-2.5 text-white shadow-xs">
            <Avatar className="size-10 ring-2 ring-white/30" happy />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-semibold">{site.name}</span>
                <span className="shrink-0 text-[11px] opacity-80">{t.now}</span>
              </div>
              <p className="truncate text-xs opacity-85">{t.anything}</p>
            </div>
          </div>
        </aside>

        {/* Active iMessage thread */}
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 items-center justify-center gap-2 border-b border-line px-4 py-2 text-xs text-soft">
            <Avatar className="size-6" happy />
            <span className="font-semibold text-ink">{site.name}</span>
            <span className="inline-flex items-center gap-1">
              <i className="size-1.5 rounded-full bg-[#34c759]" aria-hidden />
              {t.online}
            </span>
          </div>

          <div
            ref={log}
            role="log"
            aria-live="polite"
            className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-4 py-4 sm:px-6"
          >
            <p className="bubble self-start text-[15px]" data-tail>
              {t.anything}
            </p>
            {entries.map((entry, i) =>
              entry.me ? (
                <p key={i} className="bubble self-end break-words text-[15px]" data-me data-tail>
                  {entry.text}
                </p>
              ) : (
                <div key={i} className="self-start">
                  <ReplyBubble reply={entry.reply} />
                </div>
              ),
            )}
            {typing && (
              <span className="bubble typing self-start" data-tail aria-label="...">
                <i />
                <i />
                <i />
              </span>
            )}
          </div>

          <div className="shrink-0 border-t border-line bg-panel/80 px-4 py-3 sm:px-5">
            {left.length > 0 && (
              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {left.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => pickTopic(topic)}
                    className="rounded-full bg-side px-3 py-1.5 text-xs font-medium text-accent-ink shadow-[inset_0_0_0_1px_var(--line)] transition-colors hover:bg-accent hover:text-white"
                  >
                    {topicLabel[topic]}
                  </button>
                ))}
              </div>
            )}
            <form onSubmit={onSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t.type}
                aria-label={t.type}
                className="h-10 min-w-0 flex-1 rounded-full bg-side px-4 text-sm outline-none shadow-[inset_0_0_0_1px_var(--line)] placeholder:text-soft focus:outline-2 focus:outline-accent"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label={t.send}
                className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-white transition-opacity disabled:opacity-35"
              >
                <ArrowUp className="size-4.5 stroke-[2.4]" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </AppWindow>
  );
}
