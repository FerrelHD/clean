# Ferrel Rashad, portfolio

A portfolio that behaves like a small desktop: a lock screen, a chat, then a folder full of work.
Built with Next.js, Tailwind CSS and Motion.

```bash
npm install
npm run dev
```

## Where things are

| What | File |
| --- | --- |
| Name, links, journey, stack, notes | `src/data/site.ts` |
| Projects and case studies | `src/data/projects.json` |
| One-line project descriptions (EN/ID) | `src/data/projects.ts` |
| All interface text (EN/ID) | `src/lib/i18n.ts` |
| Length and timing of the scroll opening | `src/lib/timeline.ts` |
| Music, synthesized in the browser | `src/lib/synth.ts` |

To add a project, add an entry to `projects.json`, a line to `projects.ts`, and a screenshot at
`public/projects/<slug>.webp`.

Layout inspired by [farhanfym.my.id](https://farhanfym.my.id). The code, wallpaper, icons and music
were made for this site. Tool logos come from [Simple Icons](https://simpleicons.org) (CC0).
