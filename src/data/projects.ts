import type { Lang } from "@/lib/i18n";
import { logos, type LogoId } from "./logos";
import data from "./projects.json";

export type Kind = "web" | "creative" | "ml" | "games";

export type Project = {
  slug: string;
  title: string;
  year: string;
  kind: Kind;
  description: string;
  tech: string[];
  live?: string;
  download?: string;
  github?: string;
};

export const projects = data as Project[];
export const kinds: Kind[] = ["web", "creative", "ml", "games"];
/** Whether a project lists this technology, in any version: "React 19" is React. */
export const uses = (p: Project, id: LogoId) => p.tech.some((name) => name.startsWith(logos[id].name.split(" ")[0]));
export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

// One plain line per project, shown on the cards and under the title.
const lines: Record<string, Record<Lang, string>> = {
  notchflow: {
    en: "Turns the MacBook notch into a home for music, timers and system stats",
    id: "Mengubah notch MacBook jadi tempat musik, timer, dan info sistem",
  },
  "araki-art": {
    en: "An editorial archive of Hirohiko Araki's work with fashion houses",
    id: "Arsip editorial tentang karya Hirohiko Araki bersama rumah mode",
  },
  "persona-3": {
    en: "A portfolio that plays like a game menu, sounds included",
    id: "Portfolio yang rasanya seperti menu game, lengkap dengan suaranya",
  },
  "nusantara-observatory": {
    en: "Indonesia's earthquakes on one live map",
    id: "Gempa di Indonesia dalam satu peta langsung",
  },
  vhs: {
    en: "A wall of 3D tapes behind a curved CRT screen",
    id: "Deretan kaset 3D di balik layar CRT yang melengkung",
  },
  chemicvll: {
    en: "My days in one app: tasks, habits, job applications and savings, in pixel art",
    id: "Hari-hariku dalam satu aplikasi pixel art: tugas, kebiasaan, lamaran, dan tabungan",
  },
  tactiq: {
    en: "Live pitch tracking and player scouting for football analysts",
    id: "Pelacakan lapangan dan pencarian pemain untuk analis sepak bola",
  },
  "fersya-bakery": {
    en: "Pre-orders for a home bakery, from picking a box to tracking it",
    id: "Pre-order untuk toko roti rumahan, dari pilih isi kotak sampai lacak pesanan",
  },
  "student-life": {
    en: "Tasks, schedules and focus timers in one app that works offline",
    id: "Tugas, jadwal, dan timer fokus dalam satu aplikasi yang jalan offline",
  },
  "planet-delivery": {
    en: "A retro 3D game about a small courier on tiny round planets",
    id: "Game 3D retro tentang kurir kecil di planet-planet mungil",
  },
  "charles-leclerc": {
    en: "A Formula 1 page with a tachometer that revs as you scroll",
    id: "Halaman Formula 1 dengan takometer yang ikut naik saat di-scroll",
  },
  "stock-prediction": {
    en: "A dashboard that forecasts stock moves with machine learning",
    id: "Dashboard yang memprediksi gerak saham dengan machine learning",
  },
  "street-rush": {
    en: "A fast 3D endless runner for your phone",
    id: "Endless runner 3D yang cepat untuk HP",
  },
  "gunung-gede": {
    en: "Hike Mount Gede by the Gunung Putri trail, in Roblox",
    id: "Mendaki Gunung Gede lewat jalur Gunung Putri, di Roblox",
  },
};

export const projectLine = (p: Project, lang: Lang) => lines[p.slug]?.[lang] ?? p.description;
