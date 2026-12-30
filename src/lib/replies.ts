import type { Reply } from "@/components/chat-replies";
import type { Dict } from "./i18n";

/** What a visitor can say with one click. Each can be said once. */
export const topics = ["github", "linkedin", "email"] as const;
export type Topic = (typeof topics)[number];
export const about: Record<Topic, Reply> = {
  github: { kind: "card", to: "github" },
  linkedin: { kind: "card", to: "linkedin" },
  email: { kind: "mail" },
};
export const topicLabel: Record<Topic, string> = { github: "GitHub", linkedin: "LinkedIn", email: "Email" };

/** Simple keyword replies. Anything it doesn't know is offered as an email instead. */
export function answer(asked: string, r: Dict["replies"]): Reply {
  const has = (...words: string[]) => new RegExp(`\\b(${words.join("|")})`, "i").test(asked);
  if (has("github", "repo")) return about.github;
  if (has("linkedin")) return about.linkedin;
  if (has("hire", "job", "freelance", "intern", "kerja", "magang", "loker", "rekrut"))
    return { kind: "text", text: r.hire, then: "mail", asked };
  if (has("email", "e-mail", "contact", "kontak")) return about.email;
  if (has("work", "project", "portfolio", "portofolio", "karya", "proyek"))
    return { kind: "text", text: r.work, then: "work" };
  if (has("stack", "tech", "tool", "react", "laravel", "teknologi", "bahasa")) return { kind: "text", text: r.stack };
  if (has("hi\\b", "hey", "hello", "halo", "hai", "hei", "hola")) return { kind: "text", text: r.hello };
  return { kind: "text", text: r.fallback, then: "mail", asked };
}
