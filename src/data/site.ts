import type { Lang } from "@/lib/i18n";
import type { LogoId } from "./logos";

export const site = {
  name: "Ferrel",
  fullName: "Ferrel Rashad Akeyla",
  /** In search results, where "Ferrel" alone could be anyone. */
  knownAs: "Ferrel Rashad",
  email: "ferrelrashadakeyla2014@gmail.com",
  github: "https://github.com/FerrelHD",
  linkedin: "https://www.linkedin.com/in/ferrel-rashad/",
  photo: "/portrait.webp",
  smile: "/portrait-smile.webp",
  city: "Depok",
  timeZone: "Asia/Jakarta",
  // Vercel sets this during the build. Replace it once there is a custom domain.
  url: process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000",
};

type Text = Record<Lang, string>;
export type Step = {
  /** Its name on the widget and in the row of years, where there is little room. */
  title: Text;
  place: string;
  year: string;
  when: Text;
  role: Text;
  points: Record<Lang, string[]>;
  photos: { src: string; w: number; h: number; alt: Text }[];
  /** The project that came out of it. */
  project?: string;
};

/** Newest first. The first one is the job I have now. */
export const experience: Step[] = [
  {
    title: { en: "Exzellenz", id: "Exzellenz" },
    place: "Exzellenz Institut",
    year: "2026",
    when: { en: "Since November 2026", id: "Sejak November 2026" },
    role: { en: "Fullstack Developer", id: "Fullstack Developer" },
    points: {
      en: [
        "Building ExGo, a learning platform for people who want to study abroad",
        "The student side: lessons, practice questions, mock exams and live classes",
        "The admin side, where the team looks after the content, the students and the payments",
        "Made with Laravel, React, TypeScript and PostgreSQL",
      ],
      id: [
        "Mengembangkan ExGo, platform belajar untuk persiapan studi ke luar negeri",
        "Sisi siswa: materi, latihan soal, simulasi ujian, dan live class",
        "Sisi admin, tempat tim mengelola konten, siswa, dan pembayaran",
        "Dibuat dengan Laravel, React, TypeScript, dan PostgreSQL",
      ],
    },
    photos: [
      {
        src: "/experience/exzellenz.webp",
        w: 800,
        h: 600,
        alt: { en: "Presenting ExGo to the team at Exzellenz", id: "Mempresentasikan ExGo ke tim di Exzellenz" },
      },
    ],
  },
  {
    title: { en: "Graduated", id: "Lulus kuliah" },
    place: "Universitas Gunadarma",
    year: "2026",
    when: { en: "GPA 3.69", id: "IPK 3,69" },
    role: { en: "Bachelor of Information Systems", id: "Sarjana Sistem Informasi" },
    points: {
      en: [
        "Thesis: sentiment analysis of Roblox reviews, SVM against IndoBERT",
        "The fine-tuned IndoBERT got up to 87.61% of the reviews right",
      ],
      id: [
        "Skripsi: analisis sentimen ulasan Roblox, SVM vs IndoBERT",
        "Akurasi klasifikasi sampai 87,61% dengan fine-tuned IndoBERT",
      ],
    },
    photos: [
      {
        src: "/experience/graduated.webp",
        w: 720,
        h: 410,
        alt: { en: "Ferrel with a graduation sash and flowers", id: "Ferrel dengan selempang kelulusan dan bunga" },
      },
    ],
  },
  {
    title: { en: "Six Monkeys Studio", id: "Six Monkeys Studio" },
    place: "Six Monkeys Studio",
    year: "2025",
    when: { en: "Freelance · June to September 2025", id: "Freelance · Juni sampai September 2025" },
    role: { en: "Game & 3D Environment Developer", id: "Game & 3D Environment Developer" },
    points: {
      en: [
        "Designed and optimised the Mount Gede trail via Gunung Putri in Roblox Studio",
        "Terrain and plants that follow the real mountain",
        "More than 4,000,000 visits, all organic",
      ],
      id: [
        "Merancang dan mengoptimalkan jalur Gunung Gede via Gunung Putri di Roblox Studio",
        "Topografi medan dan vegetasi yang mengikuti gunung aslinya",
        "Lebih dari 4.000.000 kunjungan secara organik",
      ],
    },
    project: "gunung-gede",
    photos: [
      {
        src: "/projects/gunung-gede.webp",
        w: 1532,
        h: 842,
        alt: { en: "The Mount Gede trail in Roblox", id: "Jalur Gunung Gede di Roblox" },
      },
      {
        src: "/experience/six-monkeys.webp",
        w: 720,
        h: 540,
        alt: { en: "A waterfall on the trail, open in Roblox Studio", id: "Air terjun di jalur itu, dibuka di Roblox Studio" },
      },
    ],
  },
  {
    title: { en: "Lab assistant", id: "Asisten lab" },
    place: "Universitas Gunadarma",
    year: "2025",
    when: { en: "February 2025 to October 2026", id: "Februari 2025 sampai Oktober 2026" },
    role: { en: "Assistant, Advanced Management Laboratory", id: "Asisten Laboratorium Manajemen Lanjut" },
    points: {
      en: [
        "Guided weekly practical classes for students",
        "Taught databases, programming logic and flowcharts of business processes",
      ],
      id: [
        "Membimbing praktikum mingguan mahasiswa",
        "Mengajar basis data, logika pemrograman, dan flowchart proses bisnis",
      ],
    },
    photos: [
      {
        src: "/experience/lab.webp",
        w: 636,
        h: 477,
        alt: { en: "Four lab assistants in front of the whiteboard", id: "Empat asisten lab di depan papan tulis" },
      },
      {
        src: "/experience/lab-2.webp",
        w: 720,
        h: 480,
        alt: { en: "Four lab assistants posing in a classroom", id: "Empat asisten lab berpose di kelas" },
      },
    ],
  },
  {
    title: { en: "Started college", id: "Mulai kuliah" },
    place: "Universitas Gunadarma",
    year: "2022",
    when: { en: "2022 to 2026", id: "2022 sampai 2026" },
    role: { en: "Information Systems student", id: "Mahasiswa Sistem Informasi" },
    points: {
      en: ["Made games alongside my classes, such as Street Rush in Unity"],
      id: ["Membuat game di sela kuliah, seperti Street Rush di Unity"],
    },
    project: "street-rush",
    photos: [
      {
        src: "/experience/college.webp",
        w: 720,
        h: 540,
        alt: { en: "Street Rush open in Unity on a laptop", id: "Street Rush dibuka di Unity di laptop" },
      },
    ],
  },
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
