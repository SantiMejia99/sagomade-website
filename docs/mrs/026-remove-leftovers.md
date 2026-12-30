# MR 026: Remove what the old home left behind

**Status:** built, waiting for the owner to merge · **Branch:** `main-site/remove-leftovers` · **PR title:** Remove the old home grid, the typing effect and two unused packages
**Written by:** orchestrator · **Built by:** orchestrator
**Base:** `main` at `8b6ef16`.

## Goal
The new home (MR 015) and the loading screen (MR 019) replaced code that is still in the repo. Remove it, so the next steps start clean. Nothing may look or behave differently.

## In scope
- The old home grid: `infinite-playground-grid.tsx` and the three files only it used (`project-card.tsx`, `active-card.ts`, `terminal-readout.tsx`), its styles, settings and layout code.
- `ui/typing-animation.tsx`, and the packages `gsap` and `react-day-picker`.
- The lines about them in `README.md` and `.claude/agents/implementer.md`.

## Out of scope
- `src/features/retro/` (kept on purpose, waiting for the owner) and the packages only it uses: `@react-three/fiber`, `@fontsource-variable/geist`.
- The home, About, the project pages.

## Acceptance criteria
- [x] Every page looks the same before and after at 1440 and 375 px.
- [x] The home's readout types the same text in the same font.
- [x] `scripts/check.sh` passes.

## Privacy notes
The site no longer stores `gridLayoutSeed` in the visitor's browser session.

## Review notes (filled by /end)
- (empty)
