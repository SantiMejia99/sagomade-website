# Sago Made: Personal Portfolio

Portfolio site of Santiago Mejia Mora, a designer based in Toronto. Deployed on Vercel.

Video demo: https://youtu.be/wBHqlOYGtAY

## About the project

My coding journey began with learning front-end development fundamentals through **HTML and CSS**, which enabled me to
transform static designs into web experiences. As I progressed, I developed an interest in creating dynamic, interactive
websites, naturally drawing me toward JavaScript and modern frameworks. This **personal portfolio website** showcases my
skills in a practical, personal way: it demonstrates my technical abilities and presents my professional work, projects
and design philosophy to potential clients and employers.

The site has four parts:

- **Home (`/`)**: a full-screen, endlessly pannable grid of project tiles floating in a dark void, curved like a CRT
  screen. Drag, scroll or swipe in any direction; most tiles are looping video. Hovering a tile after a pause shows a
  terminal-style readout; click a tile to open the case study. A short intro plays first.
- **Project pages (`/projects/:id`)**: case-study template rendered from `src/data/projectData.json` (overview, vision,
  problem, research, process, solution, impact, images and "deep dive" dialogs). On wide screens a chapter scrubber
  (tick rail on the left) jumps between sections. Typography projects also get an interactive type playground.
- **About (`/about`)**: interactive tiles: links (CV, portfolio, LinkedIn, GitHub), the projects with their colours and
  tools, the Espacio Ideal typeface to type with, results, the "Design Uptime" chart of logged design sessions from
  `src/data/designActivities.json`, and Toronto's temperature today from [Open-Meteo](https://open-meteo.com) (no key).
- **Contact (`/contact`)**: contact details and availability (the route exists but is not linked from the nav).

Every in-app navigation runs through a full-screen pixel-dissolve transition (GSAP).

## Tech stack

- [Vite 6](https://vite.dev) + [React 19](https://react.dev) + TypeScript (strict)
- [React Router 7](https://reactrouter.com) with lazy-loaded routes
- [Tailwind CSS 4](https://tailwindcss.com) via `@tailwindcss/vite`, plus `tw-animate-css`
- [GSAP](https://gsap.com) (page transition), [Motion](https://motion.dev) (typing animation, chapter scrubber)
- [three.js](https://threejs.org) with `@react-three/fiber` (retro intro scene, not wired in yet)
- [Headless UI](https://headlessui.com) (dialogs), [lucide-react](https://lucide.dev) (icons)
- [Vercel Analytics](https://vercel.com/docs/analytics) and Speed Insights

## Getting started

Requires Node 20+.

```bash
npm ci
npm run dev        # dev server at http://localhost:5173
```

| Script                 | What it does                                                     |
| ---------------------- | ---------------------------------------------------------------- |
| `npm run dev`          | Start the Vite dev server                                        |
| `npm run build`        | Type-check (`tsc -b`) and build to `dist/`                       |
| `npm run preview`      | Serve the production build locally                               |
| `npm run lint`         | ESLint                                                           |
| `npm run format`       | Format with Prettier                                             |
| `npm run format:check` | Check formatting without writing                                 |
| `scripts/check.sh`     | Lint, type-checking build and privacy scan (run before every PR) |

There are no automated tests; `scripts/check.sh` is the gate. The repo is public: never commit personal emails or phone
numbers, `.env` files or keys (`scripts/privacy_check.py` enforces it; see `AGENTS.md`).

## Project structure

```
public/
  fonts/                 Espacio Ideal typeface (used by the type playground)
  videos/grid/           Home-grid loops (mp4, webm) and posters
  intro/                 Placeholder images for the retro intro scene
  projects/<slug>/       Case-study images, referenced from projectData.json
  share/                 1200 x 630 pictures for link previews
src/
  main.tsx               Entry point
  App.tsx                Router, lazy routes, Vercel Analytics / Speed Insights
  index.css              Tailwind import, fonts, global styles, CSS variables
  pages/                 home.tsx, about.tsx, contact.tsx, NotFound.tsx, projects/projects-page.tsx
  components/
    Layout.tsx, PixelPageTransition.tsx, transitionRef.ts   Route layout and page transition
    LoadingScreen-v2.tsx
    playground/          The home grid: infinite grid, project card, terminal readout, grid data and void config
    ui/                  Generic primitives: button, image, detail-dialog, chapter-scrubber, typing-animation, ...
  features/about/        The About page: one file per tile, data.ts (what they show), about.css
  features/shell/        Logo, dock and search around every page; make-thumbs.mjs makes the search pictures
  features/retro/        Retro intro scene (three.js) and CRT styles; not imported by any page yet
  data/                  projectData.json, designActivities.json
  app/dashboard/data.json   Home-grid project list (read by components/playground/grid-data.ts)
  lib/                   utils (cn), page titles and descriptions, page scroller
tools/grid-animations/   Render scripts and sources for the animated grid stills (not part of the site build)
docs/                    Workflow: LOG.md, handoff, MR briefs, plans, ADRs (see AGENTS.md)
```

The `@/` import alias points to `src/` (configured in `vite.config.ts` and `tsconfig.app.json`).

## Editing content

- **Add or edit a case study**: add an entry to `src/data/projectData.json` keyed by its id (image fields are indexes
  into `images`). To show it on the home grid, add it to `src/app/dashboard/data.json` and its loop to
  `public/videos/grid/`.
- **Add or replace a project image**: run `python3 scripts/image_variants.py` (needs `cwebp`) and commit the 800 px and
  1600 px copies and `src/data/imageManifest.json` it writes, so phones load the small copy.
- **After adding a case study or changing its hero image**: run `python3 scripts/share_images.py` (macOS, needs `cwebp`)
  and commit `public/share/`, the pictures link previews show. The build stops if a project has none.
- **Page titles and descriptions**: `src/lib/page-meta.ts`. Projects take theirs from `title` and `overview`. A new page
  needs an entry there, or its address answers 404 on Vercel.
- **Log a design session**: append `{ "date": "YYYY-MM-DD", "weight": <hours>, "entry": "..." }` to
  `src/data/designActivities.json`. The totals and the chart on the About page follow.

## Deployment

Deployed on Vercel from `main`. The build writes an HTML file for every page, plus `404.html`, `robots.txt` and
`sitemap.xml` (`scripts/page_files.ts`); Vercel serves those files, and any other address gets `404.html` with
status 404. `vercel.json` drops trailing slashes and sets how long browsers cache static files.
