import type { Lang } from "@/lib/i18n";
import { projects } from "./projects";

export type Photo = {
  src: string;
  /** The project it belongs to. */
  slug: string;
  w: number;
  h: number;
  /** Without one, the project's own line is shown. */
  caption?: Record<Lang, string>;
};

// The size of each project's own picture, which is also on its card in Work.
const covers: Record<string, [number, number]> = {
  notchflow: [1600, 800],
  "araki-art": [1600, 753],
  "persona-3": [1024, 482],
  "nusantara-observatory": [1600, 848],
  vhs: [1600, 844],
  chemicvll: [1600, 800],
  tactiq: [1600, 778],
  "fersya-bakery": [1600, 800],
  "student-life": [1600, 851],
  "planet-delivery": [1280, 720],
  "charles-leclerc": [1600, 850],
  "stock-prediction": [1024, 542],
  "street-rush": [1380, 776],
  "gunung-gede": [1532, 842],
};

const wide = { w: 1600, h: 1000 };
const tall = { w: 780, h: 1688 };

// More of a project: public/projects/<slug>-<n>.webp, counting from 2.
const more: Record<string, Omit<Photo, "src" | "slug">[]> = {
  "nusantara-observatory": [
    { ...wide, caption: { en: "Playing past earthquakes back", id: "Memutar ulang gempa yang sudah lewat" } },
    { ...wide, caption: { en: "Every quake, fire and volcano in a list", id: "Semua gempa, titik api, dan gunung dalam daftar" } },
    { ...wide, caption: { en: "The start of the guided tour", id: "Awal dari tur ekspedisinya" } },
    { ...tall, caption: { en: "The same map on a phone", id: "Peta yang sama di HP" } },
  ],
  "araki-art": [
    { ...wide, caption: { en: "The capsules, one for each part", id: "Kapsulnya, satu untuk tiap part" } },
    { ...wide, caption: { en: "Plates that pass by sideways as you scroll", id: "Pelat yang lewat ke samping saat di-scroll" } },
    { ...tall, caption: { en: "The first page on a phone", id: "Halaman pertama di HP" } },
  ],
  vhs: [
    { ...wide, caption: { en: "Going through the tapes", id: "Melihat-lihat kasetnya" } },
    { ...wide, caption: { en: "Each tape has its own colour", id: "Tiap kaset punya warnanya sendiri" } },
    { ...tall, caption: { en: "The tapes on a phone", id: "Kasetnya di HP" } },
  ],
  "planet-delivery": [
    { w: 1280, h: 720, caption: { en: "Bram, who runs the station on Verdant", id: "Bram, penjaga stasiun di Verdant" } },
    { w: 1280, h: 720, caption: { en: "Glacia, where everything is slippery", id: "Glacia, semuanya licin" } },
    { w: 1280, h: 720, caption: { en: "Vortex, where the neighbours live upside down", id: "Vortex, tetangganya tinggal terbalik" } },
    { w: 1280, h: 720, caption: { en: "The route past the five planets", id: "Rute melewati kelima planet" } },
  ],
  "charles-leclerc": [
    { ...wide, caption: { en: "The car and the numbers", id: "Mobil dan angka-angkanya" } },
    { ...wide, caption: { en: "The signature draws itself", id: "Tanda tangan yang tergambar sendiri" } },
  ],
  chemicvll: [
    { ...wide, caption: { en: "The quest board, where every task is a note", id: "Papan quest, tiap tugas jadi selembar catatan" } },
    { ...wide, caption: { en: "Job applications climb from wishlist to offer", id: "Lamaran kerja mendaki dari wishlist sampai offer" } },
    { ...wide, caption: { en: "Walking through the village", id: "Jalan-jalan di desanya" } },
    { ...tall, caption: { en: "The dashboard on a phone", id: "Dashboard-nya di HP" } },
  ],
  "fersya-bakery": [
    { ...wide, caption: { en: "A box picked by mood", id: "Kotak pilihan sesuai mood" } },
    { ...tall, caption: { en: "The shop on a phone", id: "Tokonya di HP" } },
  ],
  "student-life": [{ ...tall, caption: { en: "Signing in on a phone", id: "Halaman masuk di HP" } }],
  "street-rush": [
    { w: 720, h: 1280, caption: { en: "Putting the settings menu together in Unity", id: "Menyusun menu pengaturan di Unity" } },
    { w: 720, h: 1280, caption: { en: "Drawing the menus in Figma first", id: "Menggambar menunya dulu di Figma" } },
  ],
  "gunung-gede": [
    { w: 1600, h: 900, caption: { en: "On the way through the tall grass", id: "Di jalan, lewat rumput tinggi" } },
    { w: 1600, h: 900, caption: { en: "A group picture at the waterfall", id: "Foto bareng di air terjun" } },
    { w: 1600, h: 900, caption: { en: "Sitting down by the river", id: "Duduk dulu di pinggir sungai" } },
    { w: 1600, h: 1000, caption: { en: "At the top, 2,962 metres up", id: "Di puncak, 2.962 mdpl" } },
  ],
};

export const photos: Photo[] = projects.flatMap(({ slug }) => {
  const [w, h] = covers[slug];
  return [
    { src: `/projects/${slug}.webp`, slug, w, h },
    ...(more[slug] ?? []).map((p, i) => ({ ...p, src: `/projects/${slug}-${i + 2}.webp`, slug })),
  ];
});
