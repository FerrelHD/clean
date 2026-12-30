"use client";

import { ArrowUp, Mail } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { site } from "@/data/site";
import { lens } from "@/lib/lens";
import { row, shade, useIsland } from "@/lib/use-island";
import { Avatar } from "./avatar";
import { brands } from "./icons";
import { useOS } from "./os-provider";

const WIDTH = 320;
const tile = "rounded-2xl bg-ink/6 text-accent-ink transition-[background-color,scale] hover:bg-ink/10 active:scale-95";

const Brand = ({ id }: { id: keyof typeof brands }) => (
  <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
    <path d={brands[id]} />
  </svg>
);

/**
 * The portrait in the menu bar. Pressing it stretches its pill into a contact card, with the
 * portrait growing into the middle of it, the way the music pill becomes a player.
 */
export function ProfileCard({ visible }: { visible: boolean }) {
  const { t, goTo } = useOS();
  const { open, tap, show, hide, box } = useIsland(visible, WIDTH);
  const [copied, setCopied] = useState(false);
  // Not every computer has a mail program, so the address is copied as well.
  const copy = () => navigator.clipboard?.writeText(site.email).then(() => setCopied(true), () => {});
  const action = `${tile} flex h-15 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium`;

  return (
    <motion.div {...box} className="island profile group relative">
      {open && <span className="island-away" onClick={hide} />}
      <span className="island-skin">
        <motion.span className="island-shade" variants={shade} />
        <span ref={lens} className="glass absolute inset-0 rounded-[inherit]" />
      </span>
      <button
        ref={tap}
        type="button"
        inert={open}
        aria-expanded={open}
        aria-label={t.profile}
        data-cursor={t.cursor.open}
        onClick={() => {
          setCopied(false);
          show();
        }}
        className="relative flex h-11 items-center gap-2 rounded-full p-1.5 sm:pr-4"
      >
        <span className="size-8" />
        <span className="profile-name hidden text-[15px] font-semibold sm:inline">{site.name}</span>
      </button>
      <span className="profile-face">
        <Avatar className="size-full" happy={open} />
      </span>

      <div className="island-card flex flex-col px-3.5 pt-[122px] text-center" role="group" aria-label={t.profile} inert={!open}>
        <motion.p variants={row(0)} className="text-xl leading-6 font-semibold tracking-tight">
          {site.fullName}
        </motion.p>
        <motion.p variants={row(1)} className="mt-1 flex items-center justify-center gap-1.5 text-[13px] leading-5 text-soft">
          <span className="size-2 rounded-full bg-[#2fc552]" /> {t.online} · {t.open}
        </motion.p>
        <motion.div variants={row(2)} className="mt-4 flex gap-2">
          <a
            data-first
            href={site.github}
            target="_blank"
            rel="noopener"
            className={action}
          >
            <Brand id="github" /> GitHub
          </a>
          <a href={site.linkedin} target="_blank" rel="noopener" className={action}>
            <Brand id="linkedin" /> LinkedIn
          </a>
          <a href={`mailto:${site.email}`} onClick={copy} className={action}>
            <Mail className="size-5" />
            <span aria-live="polite">{copied ? t.replies.copied : "Email"}</span>
          </a>
        </motion.div>
        <motion.div variants={row(3)} className="mt-2">
          <button
            type="button"
            onClick={() => {
              hide();
              goTo("top");
            }}
            className={`${tile} flex h-11 w-full items-center justify-center gap-1.5 text-sm font-medium`}
          >
            <ArrowUp className="size-4" /> {t.home}
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}
