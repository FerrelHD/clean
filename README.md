# Ferrel Rashad, portfolio

A portfolio that behaves like a small desktop: a lock screen, a chat, then a folder full of work.
Built with Next.js, Tailwind CSS and Motion.

**Live: [ferrelrashad.my.id](https://ferrelrashad.my.id)**

[![The lock screen, with a message waiting](docs/lock.webp)](https://ferrelrashad.my.id)

| Hero | Folder | Desktop |
| --- | --- | --- |
| ![The headline between stickers](docs/hero.webp) | ![Project cards coming out of a folder](docs/folder.webp) | ![The projects in a window, with widgets and a dock](docs/desktop.webp) |

```bash
npm install
npm run dev
```

## Where things are

| What | File |
| --- | --- |
| Name, links, experience, stack, notes | `src/data/site.ts` |
| Projects | `src/data/projects.json` |
| Case studies, by project slug | `src/data/case-studies.json` |
| One-line project descriptions (EN/ID) | `src/data/projects.ts` |
| Pictures in the Photos app, with captions (EN/ID) | `src/data/photos.ts` |
| All interface text (EN/ID) | `src/lib/i18n.ts` |
| Length and timing of the scroll opening | `src/lib/timeline.ts` |
| Songs, streamed as Apple Music previews | `src/lib/music.ts` |

To add a project, add an entry to `projects.json` and to `case-studies.json`, a line to
`projects.ts`, a screenshot at `public/projects/<slug>.webp`, and its size to `photos.ts`.

The motion is inspired by [farhanfym](https://farhanfym.my.id).

The code and icons were made for this site. The songs belong to their artists and are played as
previews that Apple Music publishes. Tool logos come from [Simple Icons](https://simpleicons.org) (CC0).
