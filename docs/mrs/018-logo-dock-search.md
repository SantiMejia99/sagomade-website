# MR 018: New logo, dock and search

**Status:** PR open, waiting for the owner to merge · **Branch:** `main-site/logo-dock-search` · **PR title:** Replace the navigation with the corner logo, dock and search
**Written by:** builder session, for the owner · **Built by:** builder session (Claude Code)

## Goal
Step 2 of `docs/plans/windows-build.md`. The two pills at the top become the small logo and the dock from the prototype, and visitors can search
every project. Pages still open the way they do today.

## What visitors get
- **Logo**, top left: the small vector logo with the Swap hover. Goes to the home.
- **Dock**, top right: About, then search. A small square marks About while it is on screen.
- **Resting:** both shrink into their corners after a few seconds and grow when the pointer comes near, a key is pressed or keyboard focus enters.
- **Search:** the magnifying glass or Cmd/Ctrl + K. Lists the home, About, Contact and all 14 projects; also finds by client, category, year and tool.
- Open projects and the minimise, shrink and close buttons are not in the dock yet. They come with steps 4 and 5.

## Decisions for the owner
| # | Question | Written into this brief |
|---|---|---|
| 1 | On a phone, the prototype needs two taps: one to enlarge the resting dock, one to press. Keep that? | No. One tap always works, and the touch area stays 44 px while the dock is small |
| 2 | Nothing links to `/contact` today. Should search list it? | Yes. It holds only the public email, location and two links |

## In scope
1. **New folder `src/features/shell/`**, taken from the prototype (local branch `claude/relaxed-mclean-dbd9d4`, commit `cb12b77`):
   `SystemBar`, `Logo` and `logo.css`, `Launcher`, `use-awake`, `screen-path`, the `BAR` and `IDLE` numbers, `thumbs/` and `make-thumbs.mjs`.
   Only the logo, dock and search parts of `windows.css`, with a `shell-` prefix. Window code stays behind.
2. **`Layout.tsx`** shows it on every page. `NavigationMenu.tsx`, `VOID.crt.navStrength` and the logo preload in `index.html` are removed.
3. **Look:** as in the prototype now: half-pixel hairline, no outline around the screen, 8 px around and between the buttons in use, 6 px at rest (4 px on phones).
   The hairline's drawing covers only the top strip, not the whole screen.
4. **Opening pages:** through today's pixel transition. Choosing the page already on screen does nothing. Logo and About are real links, so opening in a new
   tab works.
5. **Start at the top:** a page opened from the dock, search or grid starts at its top, and a project opened from another project starts fresh.
   Measured on the live site 2026-12-29: going from project 1, scrolled down, straight to project 2 opens it about 3,800 px down. Search makes that
   common. Back and forward keep the browser's own scroll position.
6. **Waking:** every key except arrows, Space, Page Up/Down, Home and End. Not while typing in a field, nor with Cmd/Ctrl shortcuts.
7. **Layers:** above the pages and the section rail; under the loading screen, the pop-ups and the pixel transition. Cmd/Ctrl + K does nothing while one of
   those is showing. The first rest countdown starts when the loading screen ends, so visitors see the dock at full size.
8. **Loading:** search and its project data load on first use, or when the pointer nears the dock. Importing `projectData.json` in the dock would add it to
   every first visit. Project images load only when search opens.

## Out of scope
- Pages over the home, addresses, window buttons and small windows (steps 4 and 5). Button style of the pages (step 3).
- The space above page titles stays as it is, even though the new bar is shorter than the pills.
- Page text and data, the section rail (PR 12), the loading screen's look, the home grid, new dependencies.

## Acceptance criteria (each one checkable)
- [x] At 375, 820, 1068 and 1440 px, the home, projects 1, 2 and 13, About, Contact and an unknown address are reachable by mouse, by keyboard alone and by
      touch, and no title is covered by the logo or dock at the top of the page.
- [x] Gaps left, right, above and between About and search are 8 px in use, within 0.5 px. The dock and logo never overlap at 320 px.
- [x] One tap on About or search works at rest on a touch screen; touch areas are at least 44 px high.
- [x] Search: opens with the button and Cmd/Ctrl + K, finds all 14 projects by title, arrows and Enter work, Escape closes it and focus returns to where it was.
- [x] Project to project from halfway down starts at the top, with the right images and the rail on section 1. Back returns to the earlier position.
- [x] Arrows, Space, Page Up/Down, Home and End scroll without waking the dock.
- [x] First visit: the loading screen covers the dock. A project pop-up covers it too, and Cmd/Ctrl + K does nothing there.
- [x] Reduced motion: no growing or stripe movement, everything still reachable.
- [x] Position and size of every heading, image and button inside the pages within 1 px of the build before.
- [ ] First-load script grows by at most 10 KB compressed. No project image or `projectData.json` is requested before search or a project is opened,
      apart from today's idle preload of the page chunks. Lighthouse mobile not lower than before, home and project 1. **Missed by one point on project 1**, see the review notes.
- [x] Works in Safari as well as Chrome. Console clean. `scripts/check.sh` passes.

## Commands to run (paste final lines into the PR)
```bash
scripts/check.sh
```

## Edge cases
- Bright images under the corners; a long page title at 320 px; a phone turned sideways; the address bar hiding while scrolling.
- Pressing the dock while it is still growing; clicking twice during the pixel transition, which ignores the second click.
- The type tester and other fields: typing must not wake the dock.

## Privacy notes
- Nothing real in code, tests, commits, the PR or this file.

## Review notes (filled by /end)
- Shown to the owner on localhost 2026-12-29. Their one change: **no vertical line between About and search**. The buttons now sit 8 px apart (4 px on phones),
  the same as the space around them.
- Second change, same day: **the logo rests smaller**, 10.7 px high instead of 16, so it looks as tall as the magnifying glass. Its full size and the
  height of its corner stay the same.
- **Two pages were wider than a phone** before this step: About (412 px on a 320 or 375 px phone) and project 2 (633 px). Phones lay a page like that out
  wider than the screen, so the dock would not sit in the corner. The About links wrap below 480 px; the type tester's controls wrap below 680 px, and its
  lower rows stack below 352 px. Nothing moves above those widths. This was planned for step 3.
- **Closing search puts the page back** where it was: the iPhone keyboard scrolls the page behind.
- Left gap in use measures 8.3 px, the rest 8.0. Script on first load grows by about 6 KB compressed, CSS by 0.9 KB.
- Search opens without the keyboard the first time on an iPhone, and with it once search has loaded. Both work.
- Now unused, left in place: `public/sago-logo-96.webp` and its rule in `vercel.json`; `.claude/agents/implementer.md` still names `NavigationMenu`.
- **Lighthouse mobile performance:** home 88 before (3 runs), 87, 92, 87 after. Project 1 84 before, 83 after (5 runs each, middle values); its main picture
  shows about 0.1 s later on the simulated slow phone, from the extra 6 KB of script. Accessibility: home 100, project 1 from 97 to 98.
