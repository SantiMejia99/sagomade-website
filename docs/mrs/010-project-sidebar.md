# MR 010: tighter project sidebar

**Status:** approved by the owner 2026-12-29, PR 12, merging once Vercel passes · **Branch:** `main-site/project-sidebar` · **PR title:** Tighten the project sidebar and keep it off the text
**Written by:** orchestrator · **Built by:** `implementer` agent

## Goal
The owner wants the project sidebar tighter, and not so close to the text on hover. Today its ticks grow into the text on
1024 and 1280 px screens, and its 260 px hover card covers text on every screen narrower than about 1900 px.

Measured on `main` (`c7314af`), project 7, pointer on the rail:

| Screen | Text starts | Ticks reach | Card covers text by |
|---|---|---|---|
| 1024 | 48 | 72 | 304 |
| 1280 | 48 | 80 | 312 |
| 1440 | 128 | 80 | 232 |
| 1728 | 272 | 80 | 88 |
| 1920 | 368 | 80 | 0 |

## In scope
1. `src/pages/projects/projects-page.tsx`, only the `<aside>` and one ref:
   - `left-4 xl:left-6` becomes `left-3` at every width (12 px).
   - Pass `rowHeight={14}` (was 18), `restLength={10}`, `peakLength={22}` and `contentRef`.
   - `contentRef` points at the Project Details `<section className='mb-1 text-left'>`, whose left edge is where text starts.
2. `src/components/ui/chapter-scrubber.tsx`:
   - `GAP` 20 becomes 12.
   - New optional prop `contentRef?: React.RefObject<HTMLElement | null>`: content the full card must not cover.
   - Each time the rail becomes engaged, measure the room between the rail and that element. The full card shows only when
     `CARD_WIDTH + GAP + 16` fits. Otherwise show a compact label: the section title alone, on one line, as wide as the
     title. Without `contentRef`, behave as today (full card).
   - Compact label: same border, background, blur, ink and shadow as the card; `rounded-lg px-2.5 py-1`, title at
     `text-xs font-semibold whitespace-nowrap`; no number, no description.
   - The label or card stays centred on the crest and clamped to the rail as now; re-measure its height when it changes
     between compact and full. No jump or flash of the wrong size on first hover.
   - The rail is now narrower, so widen each row's pointer area by 12 px on both sides without moving the ticks
     (for example `before:absolute before:inset-y-0 before:-inset-x-3` on the button). It must stay left of the text.

## Out of scope
- Scroll tracking, the ResizeObserver, heading ids, fixed positioning, container queries (the windows build owns these).
- Animation springs, tick colours, the breakpoint where the rail appears (1024 px), copy, any other component.

## Acceptance criteria (each one checkable)
No automated tests exist; checked by measuring in a browser.
- [x] Ticks at full length end at least 12 px before the text at every width from 1024 px up.
- [x] Below the width where the full card fits, only the one-line title shows; from 1920 px the full card shows and covers no text.
- [x] The rail is 112 px tall (was 144).
- [x] Click, arrow keys, Home and End still work; every tick keeps its accessible name including the description.
- [x] The rail stays hidden below 1024 px; nothing else on the page moves.
- [x] `scripts/check.sh` passes.

## Commands to run (paste final lines into the PR)
```bash
scripts/check.sh
```

## Edge cases
- At 1024 and 1280 px the margin is 48 px, so any readable label must overlap the text for as long as the pointer is on the rail.
- Resizing the window between two hovers must pick the right version on the next hover.

## Privacy notes
- Nothing real in code, commits, the PR or this file.

## Review notes (filled by /end)
- Measured in a browser on this build against `main`, projects 1 and 7. The longest titles are "Research & Insights" and
  "Impact & Reflection" (135 px):

| Screen | Ticks reach (text starts) | Longest label covers text by (was) |
|---|---|---|
| 1280 | 34 (48) | 133 (312) |
| 1440 | 34 (128) | 53 (232) |
| 1536 | 34 (176) | 5 (184) |
| 1728 | 34 (272) | 0 (88) |
| 1920 | full card, ends 62 px before the text | 0 (0) |

- A three-line card is 142 px tall and the rail 112, so on wide screens tall cards stay level with the top of the rail
  and hang 30 px below it.
- The label also overlaps full-width images, which start where the text does.
- Checked in Chrome only.
