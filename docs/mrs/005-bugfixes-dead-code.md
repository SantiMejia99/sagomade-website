# MR 005: Bug fixes and leftover debug logging

**Status:** built (PR open) · **Branch:** `main-site/bugfixes-dead-code` · **PR title:** Fix effect cleanup and race-condition bugs, drop debug logging
**Written by:** orchestrator · **Built by:** orchestrator

## Goal
Bring the real fixes from `claude/wizardly-allen-x2hfqa` onto `main`, and check whether anything dead is left after MR 001 and MR 002.

## In scope
- `8e5dca0` (cherry-picked with `-x`, applied cleanly): TypingAnimation memoises `motion.create()`; PixelPageTransition releases its busy lock in `finally` and kills tweens on unmount; Layout clears the shared `transitionRef` and navigation falls back to plain `navigate()`; CalendarHeatmap no longer sorts the caller's array in place and survives an empty list; Image uses React `onLoad`/`onError` and checks `img.complete`.
  Its `main.tsx` hunk (remove duplicate `<Analytics/>`) is not needed: `main` already mounts it once, in `App.tsx`.
- Remove 6 debug `console.log` lines (calendar-heatmap, about, projects-page).

## Out of scope / findings
- `92ba960`, `ba27c30`, `05f8025` (dead code, unused deps, unreferenced assets) are NOT applied: MR 001 already made the same removals, and a script over `main` finds no unused source file or dependency now (the only unimported files are the intentionally unwired retro scene).
- `05f8025` also deletes the root media scripts; the owner decided to keep them.

## Acceptance criteria
- [x] `scripts/check.sh` passes.
- [x] `grep -rn "console\.\(log\|debug\)" src` is empty.
- [x] Browser: `/about` and `/projects/9` render; clicking About on the home page navigates to `/about` through the page transition; 0 console errors.

## Privacy notes
- Nothing real in code, commits, the PR or this file.
