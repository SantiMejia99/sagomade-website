# MR 027: One button style

**Status:** planned, waiting for the owner's approval · **Branch:** `main-site/button-style` · **PR title:** Give the page buttons the dock's style
**Written by:** builder session, for the owner · **Built by:** builder session (Claude Code)
**Base:** `main` at `6add5c8` (PR 23)

## Goal
Step 3 of `docs/plans/windows-build.md`. The buttons inside the project pages come in five shapes, 24 to 57 px high. They get the size, corners and hover of
the dock, from one component.

## The style
40 px high, 10 px corners, 15 px medium text, 18 px icons, no outline. On hover thin stripes close to a solid light fill, as in the dock.

| Button | Where | Now | New |
|---|---|---|---|
| Deep Dive ↗ | 4 on every project | Pill, 57 px, bold | Quiet dark fill, arrow dimmed |
| Close (x) in the pop-up | every pop-up | Bare grey icon, 20 px | Icon button, 40 x 40 px |
| Download My Catalogue | end of every project | White pill, 42 px, dot, text slides away on hover | Filled light: the one main button of the page |
| Reset | typeface tester, project 2 | Outline, 32 px | Quiet dark fill |
| Single, Double, Triple, White, Black | typeface tester | 24 px | No fill, the chosen one filled light |
| Expand to read more | project 13 | Outline, 36 px | Quiet dark fill |

## Decisions for the owner
| # | Question | Written into this brief |
|---|---|---|
| 1 | In the prototype the stripes run through the words "Download My Catalogue" on hover and make them hard to read | The reverse of the other buttons: the light fill opens into stripes and is gone, leaving the quiet dark fill with light text |
| 2 | About has its own smaller buttons (32 px, 8 px corners), settled over several rounds on localhost | About stays as it is |
| 3 | "Font", "Weight" and "Chars" in the typeface tester look like buttons but do nothing | They lose the pill and the outline and become plain text |

## In scope
1. `src/components/ui/button.tsx`: one `Button` (quiet, main, plain; button or link) with its own CSS. The dock's `.shell-btn` takes its base from the same rules, so
   there is one definition. The dock itself must not change.
2. `detail-dialog.tsx`, `font-playground.tsx`, `projects-page.tsx` use it.
3. The download becomes a real link. Today it is a button inside a link, which is invalid and takes two Tab presses.
4. The chosen option in the tester is announced to screen readers (`aria-pressed`); the pop-up's close button gets a name.
5. Removed: `interactive-hover-button.tsx`, `button-variants.ts`, and the packages `class-variance-authority` and `@radix-ui/react-slot`, which nothing else uses.

## Out of scope
- About, contact links, the home, the section rail on the left, sliders and the frame of the typeface tester, the pop-up's panel.
- Wording. New dependencies. Small windows (step 5).

## Acceptance criteria (each one checkable)
- [ ] Every button in the table measures 40 px high with 10 px corners, on all 14 projects, at 1440, 820, 375 and 320 px. Nothing wraps inside a button or leaves the screen.
- [ ] Text is readable at rest, on hover and with keyboard focus: contrast at least 4.5 to 1.
- [ ] Each button works by mouse, touch and keyboard. The download is one Tab stop and opens the same address in a new tab.
- [ ] The dock, search, About, contact and the home are the same pixel for pixel as on `main`, at rest and on hover.
- [ ] Project pages move only where a button got lower: below each Deep Dive row by the same amount, nothing sideways.
- [ ] Reduced motion: no stripe movement, the fill changes at once. Touch: no hover style stays after a tap.
- [ ] First-load script is not larger than on `main`. Console clean. `scripts/check.sh` passes.
- [ ] The owner has seen it on localhost before anything is pushed.

## Commands to run (paste final lines into the PR)
```bash
scripts/check.sh
```

## Edge cases
- Pop-up open while its page is minimised or left with Back: still closes first.
- Long button text at 320 px. Zoom at 200%.

## Privacy notes
- Nothing real in code, tests, commits, the PR or this file.

## Review notes (filled by /end)
- (empty)
