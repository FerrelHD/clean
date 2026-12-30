"use client";

import { ArrowUp, ChevronLeft, Mail, Plus, Search, Smile, SquarePen } from "lucide-react";
import { AnimatePresence, motion, useReducedMotionConfig, type Variants } from "motion/react";
import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { chats } from "@/data/chats";
import { site } from "@/data/site";
import { loadActivity } from "@/lib/activity";
import { about, answer, topicLabel, topics, type Topic } from "@/lib/replies";
import { Avatar } from "../avatar";
import { ReplyBubble, type Reply } from "../chat-replies";
import { brands } from "../icons";
import { useOS } from "../os-provider";
import { Sent } from "../sent";
import { WindowLights } from "./window";

/** `from` is where a message was written. What was there from the start has none. */
type Entry = { me: true; text: string; from?: DOMRect } | { me: false; reply: Reply };

/** Something to say with one click. Each is offered once. */
type Suggestion = { id: string; text: string; reply: () => Reply };

const FERREL = "ferrel";
const EMOJI = ["👋", "😄", "😂", "😍", "🤯", "🥳", "👍", "🙏", "🔥", "❤️", "🚀", "☕"];

// Seconds after a message is sent: when it is read, and when the reply takes the place of the dots.
const READ = 0.55;
const REPLY = 1.45;

const pop = { type: "spring", visualDuration: 0.32, bounce: 0.28 } as const;
const glide = { type: "spring", visualDuration: 0.36, bounce: 0.16 } as const;
const none = { duration: 0 } as const;

const round = "grid shrink-0 place-items-center rounded-full bg-panel/85 shadow-[0_0_0_1px_var(--line),0_4px_14px_-6px_rgb(0_0_0/.25)] backdrop-blur-md transition-[background-color,scale] hover:bg-chip active:scale-90";

/** The menus of the text field grow out of the button they belong to, one row after another. */
const menu: Variants = {
  shut: { opacity: 0, scale: 0.3, transition: { duration: 0.13 } },
  open: { opacity: 1, scale: 1, transition: { ...pop, staggerChildren: 0.035 } },
};
const item: Variants = { shut: { opacity: 0, y: 10, scale: 0.7 }, open: { opacity: 1, y: 0, scale: 1, transition: pop } };

const aboutTopic = (topic: Topic): Suggestion => ({ id: topic, text: topicLabel[topic], reply: () => about[topic] });

/**
 * Chat, laid out like Messages on a Mac. The first conversation is with me, and the others are each
 * about something, see data/chats.ts. On small screens the list and the conversation take turns.
 */
export function Messages() {
  const { t, lang, music } = useOS();
  const calm = useReducedMotionConfig() ?? false;
  const [view, setView] = useState<"list" | "thread">("thread");
  const [thread, setThread] = useState(FERREL);
  // The conversation that was used last comes first.
  const [order, setOrder] = useState([FERREL, ...chats.map((c) => c.id)]);
  const [sent, setSent] = useState<Record<string, Entry[]>>({});
  const [asked, setAsked] = useState<string[]>([]);
  const [typing, setTyping] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState<"more" | "emoji" | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);
  const later = (seconds: number, run: () => void) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      run();
    }, seconds * 1000);
    timers.current.add(id);
  };

  const chat = chats.find((c) => c.id === thread);
  const name = chat?.title[lang] ?? site.name;
  const past = (chat?.first(lang) ?? [{ me: false, text: t.anything }]).map(
    ({ me, text }): Entry => (me ? { me, text } : { me: false, reply: { kind: "text", text } }),
  );
  const entries = [...past, ...(sent[thread] ?? [])];
  const busy = typing.includes(thread);
  const lastMine = entries.findLastIndex((e) => e.me);
  const last = entries.at(-1);
  const waiting = busy || (last?.me && last.from);

  // A conversation opens at its end, and then follows what is said.
  useLayoutEffect(() => {
    log.current!.scrollTo({ top: log.current!.scrollHeight, behavior: "instant" });
  }, [thread]);
  useEffect(() => {
    log.current!.scrollTo({ top: log.current!.scrollHeight, behavior: calm ? "instant" : "smooth" });
  }, [entries.length, busy, calm]);

  const say = (text: string, from: DOMRect, reply: Reply, to = thread) => {
    const add = (entry: Entry) => setSent((s) => ({ ...s, [to]: [...(s[to] ?? []), entry] }));
    if (reply.kind === "card" && reply.to === "github") loadActivity(); // here by the time the dots are gone
    add({ me: true, text, from });
    setOrder((o) => [to, ...o.filter((x) => x !== to)]);
    setOpen(null);
    later(READ, () => setTyping((x) => [...x, to]));
    later(REPLY, () => {
      setTyping((x) => x.filter((_, at) => at !== x.indexOf(to)));
      add({ me: false, reply });
    });
  };

  const ask = ({ id, text, reply }: Suggestion, from: DOMRect) => {
    setAsked((a) => [...a, id]);
    say(text, from, reply());
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const { x, y, height } = field.current!.getBoundingClientRect();
    setDraft("");
    // What I write to myself comes back as it is, like it does on a phone.
    const reply: Reply = thread === "self" ? { kind: "text", text } : answer(text, t.replies);
    say(text, new DOMRect(x, y, Math.min(300, text.length * 8 + 36), height), reply);
  };

  const pick = (id: string) => {
    setThread(id);
    setView("thread");
    setOpen(null);
  };

  const suggestions = (
    chat
      ? chat.asks.map(({ ask, reply }) => ({
          id: `${thread} ${ask.en}`,
          text: ask[lang],
          reply: () => reply({ t, lang, playing: music.playing ? music.index : null }),
        }))
      : topics.map(aboutTopic)
  ).filter((s) => !asked.includes(s.id));

  const summary = (reply: Reply) =>
    reply.kind === "text" ? reply.text : reply.kind === "card" ? t.replies.cards[reply.to].title : site.email;
  const q = query.trim().toLowerCase();
  const rows = order
    .map((id) => {
      const about = chats.find((c) => c.id === id);
      const last = sent[id]?.at(-1);
      const said = last && (last.me ? last.text : summary(last.reply));
      return {
        id,
        title: about?.title[lang] ?? site.name,
        line: said ?? about?.first(lang).at(-1)?.text ?? t.anything,
        when: !about || last ? t.now : "",
      };
    })
    .filter((r) => !q || `${r.title} ${r.line}`.toLowerCase().includes(q));

  return (
    <section
      aria-label={t.nav.chat}
      data-view={view}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.stopPropagation(); // it would close the window as well
        setOpen(null);
      }}
      className="messages relative h-full overflow-hidden rounded-3xl bg-panel shadow-window lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]"
    >
      <aside className="messages-list flex min-h-0 flex-col bg-side lg:relative lg:z-1 lg:m-2 lg:mr-0 lg:rounded-2xl lg:shadow-[0_0_0_1px_var(--line),0_6px_20px_-12px_rgb(0_0_0/.3)]">
        <div className="flex h-13 shrink-0 items-center justify-between px-5 lg:h-11 lg:px-3.5">
          <WindowLights title={t.nav.chat} />
          <button type="button" aria-label={t.messages.compose} onClick={() => pick(FERREL)} className={`${round} size-9 lg:hidden`}>
            <SquarePen className="size-4" />
          </button>
        </div>
        <label className="mx-3 mb-2 flex h-10 shrink-0 items-center gap-2 rounded-full bg-ink/6 px-3 focus-within:outline-2 focus-within:outline-accent lg:h-8">
          <Search className="size-4 shrink-0 text-soft" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            aria-label={t.search}
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-soft lg:text-[13px]"
          />
        </label>
        <motion.ul
          layoutScroll
          aria-label={t.messages.list}
          className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3 [scrollbar-width:none]"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {rows.map((r, i) => {
              const on = r.id === thread;
              return (
                <motion.li
                  key={r.id}
                  layout="position"
                  layoutDependency={`${order} ${q}`}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94, transition: calm ? none : { duration: 0.14 } }}
                  transition={calm ? none : glide}
                >
                  <button
                    type="button"
                    aria-current={on || undefined}
                    onClick={() => pick(r.id)}
                    className={`group/row relative isolate flex w-full items-center gap-2.5 rounded-xl px-2 py-2.5 text-left transition-colors duration-200 ${on ? "lg:text-white" : "hover:bg-ink/5"}`}
                  >
                    {on && (
                      <motion.span
                        layoutId="picked"
                        layoutDependency={`${thread} ${order} ${q}`}
                        transition={calm ? none : glide}
                        style={{ borderRadius: 12 }}
                        className="absolute inset-0 -z-1 bg-accent max-lg:hidden"
                      />
                    )}
                    {i < rows.length - 1 && (
                      <span
                        aria-hidden
                        className={`absolute right-2 bottom-0 left-15.5 h-px lg:left-14.5 bg-line ${on || rows[i + 1].id === thread ? "lg:hidden" : ""}`}
                      />
                    )}
                    <Face id={r.id} className="size-11 lg:size-10" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[15px] font-semibold lg:text-[13px]">{r.title}</span>
                        <span className={`shrink-0 text-xs lg:text-[11px] ${on ? "text-soft lg:text-white/85" : "text-soft"}`}>{r.when}</span>
                      </span>
                      <span className={`line-clamp-2 text-sm leading-snug lg:text-xs ${on ? "text-soft lg:text-white/90" : "text-soft"}`}>
                        {typing.includes(r.id) ? "…" : r.line}
                      </span>
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
        {!rows.length && <p className="absolute inset-x-0 top-32 text-center text-sm text-soft">{t.noResults}</p>}
      </aside>

      <div className="messages-thread min-h-0 min-w-0 bg-panel lg:relative">
        <div
          ref={log}
          role="log"
          tabIndex={0}
          aria-label={name}
          className="absolute inset-0 overflow-x-clip overflow-y-auto overscroll-contain px-4 pt-26 pb-18 text-[15px] -outline-offset-4 sm:px-5"
        >
          <motion.div
            key={thread}
            initial={calm ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
            className="relative flex min-h-full flex-col justify-end"
          >
            <p className="pb-3 text-center text-xs text-soft">{t.now}</p>
            {entries.map((entry, i) => {
              const tail = entries[i + 1]?.me !== entry.me && !(busy && !entry.me && i === entries.length - 1);
              const gap = !i ? "" : entries[i - 1].me === entry.me ? "mt-1" : "mt-3";
              if (entry.me)
                return (
                  <div key={i} className={`relative ${gap}`}>
                    {entry.from ? (
                      <Sent text={entry.text} from={entry.from} tail={tail} />
                    ) : (
                      <p className="bubble break-words" data-me data-tail={tail}>
                        {entry.text}
                      </p>
                    )}
                    {i === lastMine && (sent[thread]?.length ?? 0) > 0 && (
                      <Receipt read={busy || i < entries.length - 1} calm={calm} />
                    )}
                  </div>
                );
              return (
                <motion.div
                  key={i}
                  initial={calm || i < past.length ? false : { opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={pop}
                  className={`origin-bottom-left ${gap}`}
                >
                  <Received reply={entry.reply} tail={tail} />
                </motion.div>
              );
            })}
            <AnimatePresence mode="popLayout" initial={false}>
              {busy && (
                <motion.div
                  key="dots"
                  aria-hidden
                  initial={calm ? false : { opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: calm ? 0 : 0.1 } }}
                  transition={pop}
                  className="mt-3 w-fit origin-bottom-left"
                >
                  <span data-tail className="bubble typing flex h-9.5 w-15! items-center justify-center gap-1 p-0!">
                    <i />
                    <i />
                    <i />
                  </span>
                </motion.div>
              )}
              {!waiting && suggestions.length > 0 && (
                <motion.div
                  key={`ask ${suggestions.length}`}
                  exit={{ opacity: 0, transition: { duration: calm ? 0 : 0.12 } }}
                  className="mt-4 flex flex-wrap justify-end gap-1.5"
                >
                  {suggestions.map((s, i) => (
                    <motion.button
                      key={s.id}
                      type="button"
                      initial={calm ? false : { opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ ...pop, delay: 0.12 + i * 0.06 }}
                      onClick={(e) => {
                        ask(s, e.currentTarget.getBoundingClientRect());
                        e.currentTarget.style.visibility = "hidden"; // its message carries on from here
                        log.current?.focus({ preventScroll: true }); // the button is about to go
                      }}
                      className="min-h-9 rounded-full bg-panel px-3.5 py-1.5 text-sm font-medium text-accent-ink shadow-[0_0_0_1px_var(--line)] transition-colors hover:bg-accent hover:text-white"
                    >
                      {s.text}
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        <span aria-hidden className="messages-haze pointer-events-none absolute inset-x-0 top-0 h-24" />
        <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 *:pointer-events-auto">
          <span className="flex h-9 items-center gap-3 pl-2 lg:hidden">
            <WindowLights title={t.nav.chat} />
            <button type="button" aria-label={t.messages.list} onClick={() => setView("list")} className={`${round} size-9`}>
              <ChevronLeft className="mr-0.5 size-5" />
            </button>
          </span>
          <button
            type="button"
            aria-label={t.messages.compose}
            onClick={() => {
              pick(FERREL);
              field.current?.focus({ preventScroll: true });
            }}
            className={`${round} size-9 max-lg:hidden`}
          >
            <SquarePen className="size-4" />
          </button>
          <a href={`mailto:${site.email}`} aria-label={t.replies.write} className={`${round} size-9`}>
            <Mail className="size-4" />
          </a>
        </header>
        <AnimatePresence initial={false}>
          <motion.div
            key={thread}
            initial={calm ? false : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: calm ? 0 : 0.1 } }}
            transition={pop}
            className="pointer-events-none absolute inset-x-28 top-2.5 flex flex-col items-center"
          >
            <Face id={thread} className="size-12" />
            <span className="relative -mt-1.5 flex h-6 max-w-full items-center rounded-full bg-panel/90 px-2.5 text-xs font-semibold shadow-[0_0_0_1px_var(--line),0_3px_10px_-5px_rgb(0_0_0/.3)] backdrop-blur-md">
              <span className="truncate">{name}</span>
            </span>
          </motion.div>
        </AnimatePresence>

        {open && <span aria-hidden className="absolute inset-0" onClick={() => setOpen(null)} />}
        <form onSubmit={submit} className="absolute inset-x-0 bottom-0 flex items-center gap-2 p-3">
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-0 h-16 bg-linear-to-t from-panel via-panel/80 to-transparent" />
          <span className="relative">
            <button
              type="button"
              aria-label={t.messages.more}
              aria-expanded={open === "more"}
              onClick={() => setOpen((o) => (o === "more" ? null : "more"))}
              className={`${round} size-10 lg:size-9`}
            >
              <Plus className={`size-4.5 transition-transform duration-300 ${open === "more" ? "rotate-45" : ""}`} />
            </button>
            <AnimatePresence>
              {open === "more" && (
                <motion.span variants={calm ? undefined : menu} initial="shut" animate="open" exit="shut" className={`${sheet} left-0 origin-bottom-left flex-col p-1.5`}>
                  {topics.map((topic) => (
                    <motion.button
                      key={topic}
                      type="button"
                      variants={calm ? undefined : item}
                      onClick={(e) => ask(aboutTopic(topic), e.currentTarget.getBoundingClientRect())}
                      className="flex h-11 items-center gap-3 rounded-xl pr-8 pl-2 text-left text-[15px] hover:bg-ink/6"
                    >
                      <span className="grid size-8 place-items-center rounded-full bg-accent text-white">
                        {topic === "email" ? (
                          <Mail className="size-4" />
                        ) : (
                          <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
                            <path d={brands[topic]} />
                          </svg>
                        )}
                      </span>
                      {topicLabel[topic]}
                    </motion.button>
                  ))}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          <span className="relative flex h-10 min-w-0 flex-1 items-center rounded-full bg-panel/85 pr-1 pl-4 shadow-[0_0_0_1px_var(--line),0_4px_14px_-6px_rgb(0_0_0/.25)] backdrop-blur-md focus-within:outline-2 focus-within:outline-accent lg:h-9">
            <input
              ref={field}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="iMessage"
              aria-label={t.type}
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-soft lg:text-sm"
            />
            <AnimatePresence initial={false}>
              {draft.trim() && (
                <motion.button
                  type="submit"
                  aria-label={t.send}
                  initial={calm ? false : { opacity: 0, scale: 0.3 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.3, transition: { duration: calm ? 0 : 0.12 } }}
                  transition={pop}
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-white lg:size-7"
                >
                  <ArrowUp className="size-4 stroke-[2.6]" />
                </motion.button>
              )}
            </AnimatePresence>
          </span>
          <span className="relative">
            <button
              type="button"
              aria-label={t.messages.emoji}
              aria-expanded={open === "emoji"}
              onClick={() => setOpen((o) => (o === "emoji" ? null : "emoji"))}
              className={`${round} size-10 lg:size-9`}
            >
              <Smile className="size-4.5" />
            </button>
            <AnimatePresence>
              {open === "emoji" && (
                <motion.span variants={calm ? undefined : menu} initial="shut" animate="open" exit="shut" className={`${sheet} right-0 origin-bottom-right flex-wrap p-2`} style={{ width: 256 }}>
                  {EMOJI.map((emoji) => (
                    <motion.button
                      key={emoji}
                      type="button"
                      variants={calm ? undefined : item}
                      onClick={() => {
                        setDraft((d) => d + emoji);
                        // On a phone this would bring up the keyboard over the emoji.
                        if (matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true });
                      }}
                      className="grid size-10 place-items-center rounded-xl text-2xl transition-[scale] hover:scale-120 active:scale-90"
                    >
                      {emoji}
                    </motion.button>
                  ))}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </form>
      </div>
    </section>
  );
}

const sheet = "absolute bottom-full mb-2 flex rounded-2xl bg-panel shadow-[0_0_0_1px_var(--line),0_14px_40px_-10px_rgb(0_0_0/.4)]";

/** Me, or the picture of what a conversation is about. */
function Face({ id, className }: { id: string; className: string }) {
  if (id === FERREL) return <Avatar className={`${className} shrink-0`} happy />;
  return (
    <span className={`${className} relative shrink-0 overflow-hidden rounded-full`}>
      <Image src={`/chat/${id}.webp`} alt="" fill sizes="96px" />
    </span>
  );
}

function Received({ reply, tail }: { reply: Reply; tail: boolean }) {
  if (reply.kind === "text" && !reply.then)
    return (
      <p className="bubble break-words" data-tail={tail}>
        {reply.text}
      </p>
    );
  return <ReplyBubble reply={reply} />;
}

/** "Delivered" turns into "Read" as the dots appear. */
function Receipt({ read, calm }: { read: boolean; calm: boolean }) {
  const { t } = useOS();
  return (
    <motion.p
      key={read ? "read" : "delivered"}
      initial={calm ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: read ? 0 : 0.3 }}
      className="mt-1 pr-1 text-right text-[11px] font-medium text-soft"
    >
      {read ? t.messages.read : t.messages.delivered}
    </motion.p>
  );
}
