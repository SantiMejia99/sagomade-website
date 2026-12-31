# MR 027: One button style

**Status:** approved by the owner on 2026-12-31, after four rounds on localhost; built, not pushed · **Branch:** `main-site/button-style`
**PR title:** Give the page buttons one style, built from pixels
**Written and built by:** builder session (Claude Code), for the owner · **Base:** `main` at `6add5c8` (PR 23)

## Goal
Step 3 of `docs/plans/windows-build.md`. The buttons inside the project pages came in five shapes, 24 to 57 px high. They become one component with the
dock's size and corners and a hover of their own.

## The style
40 px high, 10 px corners, 15 px medium text, 18 px icons. At rest only a thin outline, no fill.

- **Hover:** the outline breaks up into 4 px pixels. They travel straight in from the nearest side and build a solid light button, from the pointer outward. The
  ones at the bottom go down and lay two thin lines under it, the echo. Leaving takes it apart, back into the outline.
- **Moving on it:** the button leans up to 3 px towards the pointer, its words and icon a little further, and the lines trail behind. Pressing drops it flat.
- **Icons** each have one movement: the arrow of Deep Dive flies out, the download drops into its tray, Reset winds back and turns on a click, Close turns a
  quarter, Expand nudges and flips.

| Button | Where | Before |
|---|---|---|
| Deep Dive | 4 on every project | Pill, 57 px, bold |
| Close in the pop-up | every pop-up | Bare grey icon, 20 px |
| Download My Catalogue | end of every project | White pill, 42 px, text slides away on hover |
| Reset | typeface tester, project 2 | Outline, 32 px |
| Single, Double, Triple, White, Black | typeface tester | 24 px; the chosen one now stays filled |
| Expand to read more | project 13 | Outline, 36 px |

## Decisions by the owner
| Question | Decision |
|---|---|
| The dock's stripes as the hover | No: they look odd behind words. Pixels and echo lines instead, the "Subtle" strength |
| A fill at rest | No, only a thin outline |
| Pixels that follow the pointer | No. Pixels only build the button, and come from its outline |

Taken over from the first version of this brief: About keeps its own smaller buttons, and "Font", "Weight" and "Chars" in the tester, which do nothing, are plain
text instead of pills. Download My Catalogue looks like the other buttons and no longer stands out as the main one.

## In scope
1. `src/components/ui/page-button.tsx` (button or link), `page-button.css`, `page-button-icons.tsx`, and `pixel-face.ts`, which draws the hover on a canvas.
2. `detail-dialog.tsx`, `font-playground.tsx` and `projects-page.tsx` use it.
3. The download is a real link: it was a button inside a link, which is invalid and took two Tab presses.
4. Screen readers hear which option in the tester is chosen, and the name of the pop-up's close button.
5. Removed: `button.tsx`, `button-variants.ts`, `interactive-hover-button.tsx`, and the packages `class-variance-authority` and `@radix-ui/react-slot`.
6. The typeface tester's lower controls stack on narrow screens. On phones the facts lay over the options, also on `main`; larger buttons made it worse.

## Out of scope
- The dock, About, contact links, the home, the section rail, the tester's sliders. Wording. New dependencies. Small windows (step 5).

## Acceptance criteria (each one checkable)
- [x] Every button is 40 px high on all 14 projects at 1440, 820, 375 and 320 px; nothing leaves the screen or makes a page scroll sideways.
- [x] Each button works by mouse, touch and keyboard. The download is one Tab stop and opens in a new tab.
- [x] The hover only grows on the way in and only shrinks on the way out; no frame over 20 ms.
- [x] Dock, logo, About, contact and the 404 page are the same pixel for pixel as on `main`.
- [x] Project pages move only up or down, where a button changed height.
- [x] Reduced motion: the fill changes at once, no lift or lean. Touch: no hover stays after a tap. A page put away while a button is hovered comes back at rest.
- [x] First load at most 0.5 kB larger, compressed. Console clean. `scripts/check.sh` passes.
- [x] The owner has seen the hover on localhost.
- [ ] The owner has seen the finished branch before anything is pushed.

## Commands to run (paste final lines into the PR)
```bash
scripts/check.sh
```

## Privacy notes
- Nothing real in code, tests, commits, the PR or this file.

## Review notes (filled by /end)
- (empty)
