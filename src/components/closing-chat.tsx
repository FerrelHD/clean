"use client";

import { ArrowUp } from "lucide-react";
import { AnimatePresence, motion, useMotionValueEvent, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { loadActivity } from "@/lib/activity";
import { about, answer, topicLabel, topics, type Topic } from "@/lib/replies";
import { cues, returning } from "@/lib/timeline";
import { useCue } from "@/lib/use-cue";
import { ReplyBubble, type Reply } from "./chat-replies";
import { Contact } from "./contact";
import { useOS } from "./os-provider";
import { Sent } from "./sent";

type Message = { me: true; text: string; from: DOMRect } | { me: false; reply: Reply };

// Seconds after a message is sent: when the dots show up, and when the reply takes their place.
const DOTS = 0.75;
const REPLY = 1.9;

/**
 * It is pinned where the desktop was. The window becomes its last bubble,
 * see window-morph.tsx, and the rest comes in around it. `--v` runs from 0 to 1.
 */
export function ClosingChat({ beat }: { beat: MotionValue<number> }) {
  const { t } = useOS();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState<false | "played" | "at once">(false);
  useMotionValueEvent(beat, "change", (b) => {
    const back = returning();
    setOn((was) => b >= cues.chat && (was || (back ? "at once" : "played")));
  });
  // The paper is there before the window shrinks, so the wallpaper never shows around it.
  const paper = useCue(beat, cues.chat, { delay: 0.08, duration: 0.28, bounce: 0, back: 0.3 });
  // The rest comes in as the last bubble lands, and is out of the way at once when that grows again.
  const landed = 0.72;
  const head = useCue(beat, cues.chat, { delay: landed + 0.06, back: 0.2 });
  const first = useCue(beat, cues.chat, { delay: landed, bounce: 0.3, back: 0.2 });
  const rest = useCue(beat, cues.chat, { delay: landed + 0.25, back: 0.2 });
  const v = (value: MotionValue<number>) => ({ "--v": value }) as React.CSSProperties;

  const [left, setLeft] = useState<Topic[]>([...topics]);
  const [dots, setDots] = useState(0);
  const [waiting, setWaiting] = useState(0);
  const field = useRef<HTMLFormElement>(null);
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

  // Keep the newest message in view.
  useEffect(() => {
    if (!messages.length) return;
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [messages, dots, waiting]);

  const say = (text: string, from: DOMRect, reply: Reply) => {
    if (reply.kind === "card" && reply.to === "github") loadActivity(); // here by the time the dots are gone
    setMessages((m) => [...m, { me: true, text, from }]);
    setWaiting((n) => n + 1);
    later(DOTS, () => setDots((n) => n + 1));
    later(REPLY, () => {
      setDots((n) => n - 1);
      setMessages((m) => [...m, { me: false, reply }]);
    });
    later(REPLY + 0.45, () => setWaiting((n) => n - 1));
  };

  const pick = (topic: Topic, chip: HTMLElement) => {
    if (waiting) return;
    say(topicLabel[topic], chip.getBoundingClientRect(), about[topic]);
    setLeft((l) => l.filter((x) => x !== topic));
    chip.style.visibility = "hidden"; // its message carries on from here
    list.current?.focus({ preventScroll: true }); // the button is about to go
  };

  const type = () => {
    const text = draft.trim();
    if (!text || !field.current || !list.current) return;
    setDraft("");
    // It rises from the field, but starts inside the list, which would cut it off.
    const { x, height } = field.current.getBoundingClientRect();
    const y = list.current.getBoundingClientRect().bottom - height;
    say(text, new DOMRect(x, y, Math.min(320, text.length * 11 + 40), height), answer(text, t.replies));
  };

  return (
    <section
      id="chat"
      data-scene
      data-on={Boolean(on)}
      className="closing relative z-10 flex h-svh min-h-136 flex-col pb-6"
    >
      <motion.div
        style={v(paper)}
        className="closing-paper absolute inset-0 -z-1 bg-linear-to-b from-(--bg-top) to-bg"
      />
      {/* All of it scrolls, the portrait too. It ends halfway behind the text field. */}
      <div
        ref={list}
        role="log"
        onScroll={(e) => e.currentTarget.toggleAttribute("data-scrolled", e.currentTarget.scrollTop > 4)}
        tabIndex={0}
        aria-label={t.nav.chat}
        className="chat-log -mb-7 min-h-0 flex-1 overflow-x-clip overflow-y-auto px-5 pt-24 pb-13 text-lg -outline-offset-4 sm:text-xl"
      >
        <div className="relative mx-auto max-w-3xl space-y-2.5 px-2">
          <motion.div style={v(head)} className="closing-pop mb-8">
            <Contact label={t.online} happy />
          </motion.div>
          <motion.p style={v(first)} className="closing-pop bubble origin-bottom-left">
            {t.done}
          </motion.p>
          <p className="closing-bubble bubble" data-slot="bubble" data-tail>
            {t.anything}
          </p>
          {messages.map((m, i) =>
            m.me ? (
              <Sent key={i} text={m.text} from={m.from} />
            ) : (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", bounce: 0.25, duration: 0.5 }}
                className="origin-bottom-left"
              >
                <ReplyBubble reply={m.reply} />
              </motion.div>
            ),
          )}
          <AnimatePresence mode="popLayout" initial={false}>
            {dots > 0 && (
              <motion.div
                key="dots"
                aria-hidden
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ type: "spring", bounce: 0.3, duration: 0.4 }}
                className="w-fit origin-bottom-left"
              >
                <span data-tail className="bubble typing flex h-12 w-19! items-center justify-center gap-1.5 p-0!">
                  <i />
                  <i />
                  <i />
                </span>
              </motion.div>
            )}
            {!waiting && left.length > 0 && (
              <motion.div
                key={left.length}
                exit={{ opacity: 0, transition: { duration: 0.14 } }}
                className="flex flex-wrap justify-end gap-2 pt-1 pb-2"
              >
                {left.map((topic, i) => (
                  <motion.button
                    key={topic}
                    type="button"
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={on ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.4 }}
                    transition={{
                      type: "spring",
                      bounce: 0.35,
                      duration: 0.5,
                      // The first time they wait for the rest of the chat to come in.
                      delay: on ? (messages.length || on === "at once" ? 0 : landed + 0.25) + i * 0.08 : 0,
                    }}
                    onClick={(e) => pick(topic, e.currentTarget)}
                    className="inline-flex h-11 items-center rounded-full bg-panel px-5 text-base font-medium text-accent-ink shadow-[0_0_0_1px_var(--line),0_4px_14px_-6px_rgb(0_0_0/.2)] transition-colors hover:bg-accent hover:text-white"
                  >
                    {topicLabel[topic]}
                  </motion.button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className="mx-auto w-[calc(100%-2.5rem)] max-w-3xl">
        <motion.form
          ref={field}
          style={v(rest)}
          className="closing-rise flex items-center gap-2 rounded-full bg-panel p-1.5 pl-5 shadow-[0_0_0_1px_var(--line),0_8px_24px_-12px_rgb(0_0_0/.25)] focus-within:outline-2 focus-within:outline-accent"
          onSubmit={(e) => {
            e.preventDefault();
            type();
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
