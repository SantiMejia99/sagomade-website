# MR 002: Home grid redesign

**Status:** design approved by the owner (WIP commit included) · **Branch:** `main-site/home-grid` · **PR title:** Redesign the home grid: void, CRT curve, looping video, terminal readout
**Written by:** orchestrator · **Built by:** orchestrator (cherry-picks only, no new code)

## Goal
Bring the home-page grid redesign from `claude/blissful-ptolemy-fmohm0` onto `main`. The grid floats in a dark void, is curved like a CRT
screen (grid and nav) with faded edges, no project sits next to itself, items are mostly looping video (sRGB-tagged so blacks match),
hover lifts the item and shows a terminal-style readout (after the user pauses; below the grid on phones), and the grabbed item stays under the pointer while dragging.

## In scope
- Cherry-pick, in order, onto `main-site/home-grid` from `origin/main`: `20bb32c` and `4378c50` through `f14534d` plus the WIP commit `3d2684a` (owner approved including it; only its playground-grid tweak is kept: its projects-page change imports `chapter-scrubber`, which belongs to MR 004, so that part is reverted here and left for MR 004) (24 commits; `5ae6349` is skipped, it is already on main via MR 001).
- Touches: `src/pages/home.tsx`,  `src/components/NavigationMenu.tsx`, new `src/components/playground/*`, `public/videos/grid/*` (mp4, webm, poster per project),
  4 project placeholder webps, removal of 10 now-unused `public/optimized/*.webp`, `package.json` (+ `@fontsource-variable/geist-mono`), `tools/grid-animations/` (render sources for the animated stills).
- Update `docs/handoff/next.md` (MR 001 is merged) and append to `docs/LOG.md`.

## Out of scope
- Chapter scrubber (MR 004), retro intro (MR 003). Note: `tools/grid-animations/` arrives with this MR because the redesign commits add it; roadmap row 004 mentions a grid-animations tool from another branch, to be compared then.
- Any new design change; the code is taken as previewed.

## Acceptance criteria (each one checkable)
- [ ] `scripts/check.sh` ends "all passed".
- [ ] Home `/` at desktop width: void background, curved grid and nav, videos play and loop, hover shows the readout after a pause, dragging keeps the grabbed item under the pointer, 0 console errors.
- [ ] Home at phone width (375): readout shows below the grid, no horizontal overflow, 0 console errors.
- [ ] `/about`, `/contact`, `/projects/1` still render.
- [ ] Sizes reported: trial run shows `public/` 35M -> 35M, `dist/` 41M -> 40M (`public/videos/grid` adds 7.5M, `public/optimized` removal offsets it). Re-measure on the real branch; ask the owner if it grows by more than ~5M.

## Commands to run (paste final lines into the PR)
```bash
scripts/check.sh
du -sh public dist
```

## Edge cases
- Autoplay of muted video on iOS; videos have webm and mp4 sources and a poster.
- Reduced-motion users: check what the code does and report.

## Privacy notes
- Nothing real in code, tests, commits, the PR or this file.

## Review notes (filled by /end)
- (empty)
