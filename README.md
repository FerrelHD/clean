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
| Songs, streamed as Apple Music previews | `src/lib/music.ts` |

To add a project, add an entry to `projects.json`, a line to `projects.ts`, and a screenshot at
`public/projects/<slug>.webp`.

The code and icons were made for this site. The songs belong to their artists and are played as
previews that Apple Music publishes. Tool logos come from [Simple Icons](https://simpleicons.org) (CC0).
