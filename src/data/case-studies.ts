import type { Lang } from "@/lib/i18n";
import data from "./case-studies.json";

type Text = Record<Lang, string>;
type ChatPicture = { src: string; w: number; h: number; caption: Text };
/** One question from the visitor, and what comes back: words or pictures. */
export type Turn = { ask: Text; replies: (Text | { pictures: ChatPicture[] })[] };

/** The long text of a project's own page. Kept apart from projects.ts, so the home page never downloads it. */
export type CaseStudy = {
  tagline: string;
  role: string;
  context: string;
  credit?: string;
  metrics: { label: string; value: string }[];
  problem: { headline: string; description: string };
  architecture: {
    headline: string;
    description: string;
    highlights: { title: string; detail: string }[];
  };
  features: { title: string; description: string; tag: string }[];
  takeaways: string[];
  /** The short version, told as a chat. With it, the long text folds away below. */
  chat?: Turn[];
};

/** By the project's slug. */
export const caseStudies: Record<string, CaseStudy> = data as Record<string, CaseStudy>;
