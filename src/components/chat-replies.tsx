"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { site } from "@/data/site";
import { ActivityGraph, useActivity } from "./activity-graph";
import { Avatar } from "./avatar";
import { brands } from "./icons";
import { useOS, type AppId } from "./os-provider";

/** Where a button below an answer leads. */
export type Then = "work" | "mail" | "leclerc" | "music" | "maps" | "photos" | "notes" | "stack";
export type Reply =
  | { kind: "text"; text: string; then?: Then; asked?: string }
  | { kind: "mail" }
  | { kind: "card"; to: "github" | "linkedin" };

const pill =
  "inline-flex h-11 items-center rounded-full bg-panel px-5 text-base font-medium text-accent-ink shadow-[0_0_0_1px_var(--line),0_4px_14px_-6px_rgb(0_0_0/.2)] transition-colors hover:bg-accent hover:text-white";

/** What comes back in the chat. Nothing opens until the visitor clicks something in here. */
export function ReplyBubble({ reply }: { reply: Reply }) {
  const { t, lang, goTo, openApp } = useOS();
  const r = t.replies;
  if (reply.kind === "card") return <LinkCard to={reply.to} />;
  if (reply.kind === "mail") return <MailReply />;
  return (
    <div className="space-y-2">
      <p className="bubble break-words whitespace-pre-line" data-tail>
        {reply.text}
      </p>
      {reply.then === "work" && (
        <button type="button" onClick={() => goTo("work")} className={pill}>
          {r.openWork}
        </button>
      )}
      {reply.then === "mail" && (
        <a href={`mailto:${site.email}?body=${encodeURIComponent(reply.asked ?? "")}`} className={pill}>
          {r.write}
        </a>
      )}
      {reply.then === "leclerc" && (
        <Link href={`/${lang}/work/charles-leclerc`} scroll={false} className={pill}>
          {r.open("Charles Leclerc")}
        </Link>
      )}
      {(reply.then === "music" ||
        reply.then === "maps" ||
        reply.then === "photos" ||
        reply.then === "notes" ||
        reply.then === "stack") && (
        <button type="button" onClick={() => openApp(reply.then as AppId)} className={pill}>
          {r.open(t[reply.then])}
        </button>
      )}
    </div>
  );
}

function MailReply() {
  const { t } = useOS();
  const [copied, setCopied] = useState(false);
  const address = useRef<HTMLParagraphElement>(null);
  const [name, host] = site.email.split("@");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
    } catch {
      // Copying can be blocked. Selecting the address leaves one key press to do by hand.
      if (address.current) getSelection()?.selectAllChildren(address.current);
    }
  };
  return (
    <div className="space-y-2">
      <p ref={address} className="bubble break-words" data-tail>
        {name}
        <wbr />@{host}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} onBlur={() => setCopied(false)} className={pill}>
          <span aria-live="polite">{copied ? t.replies.copied : t.replies.copy}</span>
        </button>
        <a href={`mailto:${site.email}`} className={pill}>
          {t.replies.write}
        </a>
      </div>
    </div>
  );
}

/** The handle and what was going on there lately. It is as dark as GitHub's own night theme. */
function GithubPicture() {
  const { t } = useOS();
  const activity = useActivity();
  return (
    <span className="days-dark block bg-[#0d1117] px-5 pt-4 pb-3.5 text-[#e6edf3]">
      <span className="flex items-center gap-2.5 text-lg font-semibold">
        <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden>
          <path d={brands.github} />
        </svg>
        {site.github.split("/").pop()}
      </span>
      <ActivityGraph activity={activity} className="mt-2.5 block w-full text-[#9198a1]" />
      <span className="mt-2.5 flex min-h-5 justify-between gap-3 text-[13px]">
        {activity && (
          <>
            <span className="font-semibold">
              {activity.total} {t.replies.activity.total}
            </span>
            <span className="text-[#9198a1]">{activity.when}</span>
          </>
        )}
      </span>
    </span>
  );
}

/** The top of the LinkedIn profile: banner, portrait, name and role. */
function LinkedInPicture() {
  return (
    <span className="relative block aspect-[1200/560] overflow-hidden bg-white text-[#1d1d1f]">
      <span className="block h-[42%] bg-linear-100 from-[#0a66c2] to-[#378fe9]" />
      <span aria-hidden className="absolute top-3 right-4 text-2xl leading-none font-bold text-white">
        in
      </span>
      <Avatar className="absolute! top-[14%] left-5 size-15 ring-3 ring-white sm:size-19 sm:ring-4" />
      <span className="absolute inset-x-5 bottom-3 block leading-snug">
        <span className="block text-lg font-semibold">Ferrel Rashad</span>
        <span className="block truncate text-[13px] text-[#56565b]">Full-Stack &amp; Creative Developer, {site.city}</span>
      </span>
    </span>
  );
}

/** A link the way a messaging app shows one: picture, title, address. */
function LinkCard({ to }: { to: "github" | "linkedin" }) {
  const { t } = useOS();
  const { title, line } = t.replies.cards[to];
  return (
    <div className="bubble w-76! max-w-full! p-0! sm:w-88!" data-tail>
      <a
        href={site[to]}
        target="_blank"
        rel="noopener"
        data-cursor={t.cursor.open}
        className="group block overflow-hidden rounded-[inherit]"
      >
        {to === "github" ? <GithubPicture /> : <LinkedInPicture />}
        <span className="block px-4 pt-3 pb-3.5 text-base leading-snug">
          <span className="block font-semibold">{title}</span>
          <span className="block text-sm text-soft">{line}</span>
          <span className="mt-1 block text-sm break-all text-accent-ink underline decoration-1 underline-offset-3">
            {site[to].replace(/^https:\/\/(www\.)?|\/$/g, "")}
          </span>
        </span>
      </a>
    </div>
  );
}
