import type { Lang } from "@/lib/i18n";
import type { LogoId } from "./logos";

export const site = {
  name: "Ferrel",
  fullName: "Ferrel Rashad Akeyla",
  email: "ferrelrashadakeyla2014@gmail.com",
  github: "https://github.com/FerrelHD",
  linkedin: "https://www.linkedin.com/in/ferrel-rashad/",
  deck: "", // a PDF in public/. While this is empty, nothing on the site offers it.
  photo: "/ferrel.webp",
  smile: "/ferrel-smile.webp",
  city: "Depok",
  timeZone: "Asia/Jakarta",
  // Vercel sets this during the build. Replace it once there is a custom domain.
  url: process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000",
};

export const journey: { slug: string; title: string; role: Record<Lang, string> }[] = [
  { slug: "notchflow", title: "NotchFlow", role: { en: "macOS engineer", id: "Engineer macOS" } },
  { slug: "tactiq", title: "TactIQ", role: { en: "Front-end lead", id: "Front-end lead" } },
  { slug: "student-life", title: "Student Life", role: { en: "Lead developer", id: "Lead developer" } },
  { slug: "stock-prediction", title: "Stock Prediction ML", role: { en: "ML engineer", id: "Engineer ML" } },
];

export const stack: { id: LogoId; use: Record<Lang, string> }[] = [
  { id: "react", use: { en: "Interfaces", id: "Antarmuka" } },
  { id: "nextdotjs", use: { en: "Websites", id: "Website" } },
  { id: "typescript", use: { en: "Everything", id: "Semuanya" } },
  { id: "vuedotjs", use: { en: "Interfaces", id: "Antarmuka" } },
  { id: "tailwindcss", use: { en: "Styling", id: "Styling" } },
  { id: "greensock", use: { en: "Motion", id: "Animasi" } },
  { id: "threedotjs", use: { en: "3D on the web", id: "3D di web" } },
  { id: "laravel", use: { en: "Back end", id: "Back end" } },
  { id: "nodedotjs", use: { en: "Back end", id: "Back end" } },
  { id: "supabase", use: { en: "Data & auth", id: "Data & auth" } },
  { id: "swift", use: { en: "Mac apps", id: "Aplikasi Mac" } },
  { id: "python", use: { en: "Machine learning", id: "Machine learning" } },
  { id: "unity", use: { en: "Games", id: "Game" } },
  { id: "blender", use: { en: "3D models", id: "Model 3D" } },
];

export const notes: Record<Lang, { title: string; body: string }[]> = {
  en: [
    { title: "Rule 1", body: "Code with precision, design for people." },
    { title: "Front end", body: "React 19, Next.js and Vue. Type-safe, responsive and 60 FPS." },
    { title: "Creative", body: "Game-style menus, Web Audio, kinetic type and GSAP." },
    { title: "Full stack", body: "Laravel, PostgreSQL and real-time APIs, end to end." },
    { title: "Off the clock", body: "3D modeling, game environments and interactive graphics." },
  ],
  id: [
    { title: "Aturan 1", body: "Ngoding dengan presisi, mendesain untuk manusia." },
    { title: "Front end", body: "React 19, Next.js, dan Vue. Type-safe, responsif, dan 60 FPS." },
    { title: "Kreatif", body: "Menu ala game, Web Audio, tipografi kinetik, dan GSAP." },
    { title: "Full stack", body: "Laravel, PostgreSQL, dan API real-time dari ujung ke ujung." },
    { title: "Waktu luang", body: "Modeling 3D, lingkungan game, dan grafis interaktif." },
  ],
};
