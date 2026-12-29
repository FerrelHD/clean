import data from "./case-studies.json";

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
};

/** By the project's slug. */
export const caseStudies: Record<string, CaseStudy> = data;
