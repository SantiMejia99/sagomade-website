# MR 023: About page as tiles

**Status:** built, waiting for the owner to look at it on localhost · **Branch:** `main-site/about-tiles` · **PR title:** Rebuild About as interactive tiles
**Written by:** orchestrator · **Built by:** `implementer` agent
**Base:** `main` at `b152248` (has the new logo, dock and search). Replaces MR 020, which the owner turned down; its branch is not merged.

## Goal
About is four links and a calendar that opens on empty months. Make it a clean bento grid in the portfolio's own look, with charts and tiles
people can play with. The owner chose this design on localhost over three rounds and said "Yes, build it". This MR is that prototype, written
properly. **The look, layout, copy and behaviour are settled: match the prototype, do not redesign it.**

The prototype is commit `a4d1ff3`, folder `src/features/about-lab/` (`git show a4d1ff3:src/features/about-lab/widgets.tsx`, also `data.ts`,
`lab.css`, `AboutLab.tsx`). `tools.ts`, which it imports, is `git show main-site/about-widgets:src/features/about/tools.ts`.

## The design
- Filled tiles `#191919` on the site's black, 32 px corners, 16 px gaps, square units on wide pages. aktiv-grotesk only. Colour comes only from the projects.
- One data mark: equal squares on a strict grid. Solid, striped, or a faint dot where empty. Never squares of different sizes to show amounts.
- Wide page, 4 columns: `objects objects intro intro / objects objects links palette / type type tools tools / logo logo results results /
  uptime uptime uptime toronto`. Reading and phone order: intro, links, objects, palette, type, tools, logo, results, uptime, toronto.
  "Find me online" stays directly after the intro everywhere; the owner asked for it near the top.

## Scope
1. `src/features/about/`: one file per tile, one for the data, one stylesheet with its own class prefix. `src/pages/about.tsx` stays a thin page.
   Shared pieces (tile, square, running number, size hook) once. No code left over from the three-layout stage.
2. The four links keep their exact addresses from the present `about.tsx`.
3. Numbers are computed from `projectData.json` and `designActivities.json`. The four results are facts from `projectData.json`; keep them and
   the project colours in the data file with their project ids.
4. Remove `src/components/calendar-heatmap.tsx` if nothing uses it. Leave the `react-day-picker` package; removing it is a separate step.
5. Update the About line in `README.md`, and About's search keywords in `src/features/shell/pages.ts` (no calendar any more).

## Made properly, beyond the prototype
- **Page transition:** links to projects open through `transitionRef` the way the dock's do (plain click only; new-tab clicks stay normal links).
- **Keyboard:** the ticks, the palette and each Toolbox row are one tab stop each, with arrow keys, Home and End inside. Uptime keeps its arrow
  keys. Everything shown on hover also shows on focus. Visible focus everywhere. Results says its new content to screen readers.
- **Touch:** every tile usable by tapping or sliding, and the page still scrolls when a finger starts on a tile.
- **Video:** the still picture swaps at once; the video loads only after the project has stayed selected for a moment (about 150 ms), so sweeping
  across 14 projects does not start 14 downloads. No video plays while its tile is off screen, nor with reduced motion.
- **Toronto:** ask Open-Meteo (no key, coordinates of the city, nothing about the visitor) only when the tile is about to come into view, once per
  page load. Until it answers, or if it never does, the tile shows the local time. Never an empty tile, no console error of our own.
- **Reduced motion:** nothing travels or counts up; states change at once.
- Works in any container (container queries, no `100vw`), because pages will open in windows later. If the prototype's page width differs from
  `PageFrame`, the prototype wins; say so in the code in one line.

## Out of scope
Home, project pages, the dock, `projectData.json`, new packages, SEO text (MR 021), the loading screen (MR 019).

## Acceptance criteria
- [ ] Screenshots at 375, 768, 1100, 1440 and 1920 px match the prototype's, apart from the live time and temperature.
- [ ] No sideways scroll and nothing cut off at 320 to 1920 px; no layout shift after the first paint.
- [ ] Totals equal those of a separate script over the same JSON (232 sessions, 684 hours, tool counts).
- [ ] Mouse, touch and keyboard checks above pass; the console is clean, also with the weather blocked.
- [ ] `scripts/check.sh` passes.

## Privacy notes
The design log and results are already public on the site. The weather request holds only Toronto's coordinates. As with any outside service, it
sees the visitor's IP address.

## Review notes (filled by /end)
- Diff read in full by the orchestrator and tested again in Chrome at 320 to 1920 px with mouse, touch and keyboard.
- Changed in review: on tablets the Uptime squares were 5 px, now 9 to 11; the "before" of the two "less" results read 0%, now 100%.
- `react-day-picker` has no user left in `src/`; removing the package is a separate step.
