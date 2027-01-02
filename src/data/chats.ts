import type { Reply } from "@/components/chat-replies";
import type { Dict, Lang } from "@/lib/i18n";
import { tracks } from "@/lib/music";
import { notes, site } from "./site";

type Text = Record<Lang, string>;
/** What an answer can depend on: the language, the time of day and the song that is playing. */
type Now = { t: Dict; lang: Lang; playing: number | null };

export type Chat = {
  id: string;
  title: Text;
  /** What is there when the conversation opens. */
  first: (lang: Lang) => { me: boolean; text: string }[];
  /** What a visitor can ask with one click. */
  asks: { ask: Text; reply: (now: Now) => Reply }[];
};

const opens = (text: Text) => (lang: Lang) => [{ me: false, text: text[lang] }];
const say = (text: Text, then?: Extract<Reply, { kind: "text" }>["then"]) => ({ lang }: Now): Reply => ({ kind: "text", text: text[lang], then });

/**
 * The conversations in the Chat app, next to the one with me. Everything said here is also
 * somewhere else on the site. The picture of each is public/chat/<id>.webp.
 */
export const chats: Chat[] = [
  {
    id: "work",
    title: { en: "Working together", id: "Kerja bareng" },
    first: opens({ en: "got something in mind? ask away", id: "ada yang mau dikerjain bareng? tanya aja" }),
    asks: [
      {
        ask: { en: "are you open to work?", id: "lagi terima kerjaan?" },
        reply: ({ t }) => ({ kind: "text", text: t.replies.hire, then: "mail" }),
      },
      {
        ask: { en: "what do you build?", id: "biasanya bikin apa?" },
        reply: say(
          { en: "fast websites, native Mac apps and small 3D worlds", id: "website yang cepat, aplikasi Mac native, sama dunia 3D kecil" },
          "work",
        ),
      },
      {
        ask: { en: "what do you use?", id: "pakai apa aja?" },
        reply: ({ t }) => ({ kind: "text", text: t.replies.stack, then: "stack" }),
      },
    ],
  },
  {
    id: "music",
    title: { en: "Music", id: "Musik" },
    first: opens({ en: "there's a music player on this page, try it", id: "di halaman ini ada pemutar musiknya, cobain deh" }),
    asks: [
      {
        ask: { en: "what's playing now?", id: "lagi muter apa?" },
        reply: ({ lang, playing }) => {
          const { title, artist } = tracks[playing ?? 0];
          const text =
            playing === null
              ? { en: "nothing yet, pick one", id: "belum ada, pilih aja satu" }
              : { en: `${title} by ${artist}`, id: `${title} dari ${artist}` };
          return { kind: "text", text: text[lang], then: "music" };
        },
      },
      {
        ask: { en: "what's in there?", id: "isinya apa aja?" },
        reply: () => ({ kind: "text", text: tracks.map((t) => `${t.title}, ${t.artist}`).join("\n"), then: "music" }),
      },
    ],
  },
  {
    id: "f1",
    title: { en: "F1", id: "F1" },
    first: opens({ en: "that red icon in the dock? it's about this", id: "icon merah di dock itu? soal ini" }),
    asks: [
      {
        ask: { en: "why 16?", id: "kenapa 16?" },
        reply: say({ en: "it's Charles Leclerc's race number", id: "itu nomor balapnya Charles Leclerc" }),
      },
      {
        ask: { en: "what does the icon open?", id: "icon-nya buka apa?" },
        reply: say(
          {
            en: "a page I made about him. scroll fast and the rev counter goes into the red",
            id: "halaman yang aku bikin tentang dia. scroll yang kencang, nanti takometernya sampai merah",
          },
          "leclerc",
        ),
      },
    ],
  },
  {
    id: "depok",
    title: { en: "Depok", id: "Depok" },
    first: opens({ en: "this is where I live", id: "aku tinggal di sini" }),
    asks: [
      {
        ask: { en: "what time is it there?", id: "di sana jam berapa?" },
        reply: ({ lang }) => {
          const time = new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: site.timeZone }).format();
          return { kind: "text", text: { en: `it's ${time} here`, id: `di sini jam ${time}` }[lang] };
        },
      },
      {
        ask: { en: "where is that?", id: "itu di mana?" },
        reply: say({ en: "just south of Jakarta", id: "persis di selatan Jakarta" }, "maps"),
      },
    ],
  },
  {
    id: "free",
    title: { en: "Off the clock", id: "Waktu luang" },
    first: opens({ en: "not everything here is work", id: "ga semuanya soal kerjaan kok" }),
    asks: [
      {
        ask: { en: "what do you do then?", id: "terus ngapain?" },
        reply: say({
          en: "3D modeling, game environments and interactive graphics",
          id: "modeling 3D, bikin lingkungan game, sama grafis interaktif",
        }),
      },
      {
        ask: { en: "can I see some?", id: "boleh lihat?" },
        reply: say({ en: "sure, they're in Photos", id: "boleh, ada di Foto" }, "photos"),
      },
    ],
  },
  {
    id: "self",
    title: { en: "Note to self", id: "Catatan sendiri" },
    first: (lang) => [{ me: true, text: `${notes[lang][0].title}: ${notes[lang][0].body}` }],
    asks: [
      {
        ask: { en: "where did I put the rest?", id: "yang lain aku taruh mana ya?" },
        reply: say({ en: "in Notes, as always", id: "di Catatan, kayak biasa" }, "notes"),
      },
    ],
  },
];
