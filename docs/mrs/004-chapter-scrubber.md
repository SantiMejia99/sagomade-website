# MR 004: Chapter scrubber on project pages, spacing tweak, grid-animations assets

**Status:** built (PR open) · **Branch:** `main-site/chapter-scrubber` · **PR title:** Add chapter scrubber to project pages
**Written by:** orchestrator · **Built by:** orchestrator (re-applied existing work, no new logic)

## Goal
Bring three pieces of the owner's unmerged work onto `main`: the chapter scrubber component, its use on the project pages, and the project-page spacing tweak.

## In scope (sources)
- `src/components/ui/chapter-scrubber.tsx`: from `claude/wizardly-allen-x2hfqa` (`7b52865`; byte-identical to the untracked copy in the blissful worktree).
- `src/pages/projects/projects-page.tsx`: the projects-page part of the WIP commit `3d2684a` (section ids, chapter list, scroll tracking, fixed scrubber rail, desktop only), re-applied with `git apply --3way`.
- The uncommitted spacing edit from `~/sagomade-website` (`projects-page.tsx`: larger gaps, section dividers removed), applied on top (clean).
- `tools/grid-animations/assets/` (10 render source images, 4.0M, from `7b52865`): MR 002 brings the tool's scripts and scenes but not these sources. Not served by the site (outside `public/`).

## Out of scope
- Anything on the home page or the grid tool's code (MR 002), the `src/` reorganisation, formatting.

## Acceptance criteria
- [x] `scripts/check.sh` passes.
- [x] `/projects/1` at 1440 px: tick rail on the left, hover shows the section card, scrolling moves the current tick, 0 console errors.
- [x] Rail is hidden below the `lg` breakpoint (class `hidden lg:block`), so phones are unchanged except for the spacing tweak.

## Privacy notes
- Nothing real in code, commits, the PR or this file.

## Review notes
- `projects-page.tsx` still has two `console.log` lines that existed before; left as is (MR 005 deals with debug logging).
