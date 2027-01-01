# MR 029: Pages as small windows

**Status:** approved by the owner on 2026-12-31, all three decisions as written · **Branch:** `main-site/small-windows` · **PR title:** Let open pages shrink to windows you can move and resize
**Written by:** builder session, for the owner · **Built by:** builder session (Claude Code)
**Base:** `main` at `edf80de` (PR 24). Parts 1 and 2 of the order of work can start at once. Part 3 waits for MR 028 (the Espacio Ideal article): both change
`projects-page.tsx`, and the article has to work inside a small window too.

## Goal
Step 5, the last one, of `docs/plans/windows-build.md`. The dock gets the middle one of its three window buttons back: it shrinks a page to a window over the home.
Windows can be dragged, resized and stacked, as in the approved prototype (`/lab/windows`, local branch `claude/relaxed-mclean-dbd9d4`).

## What visitors get
- **Three buttons** for a full page, in the dock: minimise, make smaller, close.
- **A small window** has a title bar with the page's name and the same three buttons; the middle one fills the screen again. Double-clicking the title bar does too.
- **Drag** the title bar to move it. **Resize** from any edge or corner. A window never gets under the logo and dock, and its title bar never leaves the screen.
- **Several windows** can lie over the home. Pressing one brings it to the front; the others' title bars are dimmed.
- A window that is minimised comes back as a window, with its size, place, scroll position and whatever was opened or typed in it.
- **Phones** and other screens under 768 px wide or 600 px high: no middle button, pages stay full. If a browser window gets that small, its windows are shown
  full, and are windows again when there is room.

## Decisions (approved by the owner, 2026-12-31)
| # | Question | Written into this brief |
|---|---|---|
| 1 | The home shows around the windows. Does it stay alive there, or stand still? | Alive: it moves, zooms and opens projects, as on a desktop. It rests while a window is dragged or resized, and whenever a full page covers it |
| 2 | A project is opened while small windows are on the screen. Full, or as one more window? | Full, like every new page ("everything should come up fully opened"). The windows wait behind it and show again when it is minimised, closed or made smaller |
| 3 | A Deep Dive is opened inside a small window. Does it cover the window or the whole screen? | The whole screen, as today: the text needs the room |

Already decided: three buttons in this order, title bar and look from the prototype, going home minimises everything, open pages are forgotten after a reload.

## Addresses
The rule stays: the address names the page in front. Whether a page is full or a window, and where it lies, is not part of the address or the browser's history.

| Visitor does | Result |
|---|---|
| Makes the front page smaller or full, moves or resizes it | Address and history unchanged |
| Presses a window that is not in front | Its address, one new step, as when switching in the dock |
| Presses the front window | Nothing |
| Pans or zooms the home beside a window | Nothing; the window stays in front |
| Minimises or closes the front window | The next window or page behind it, or `/` |
| Goes back or forward to a page | That page in front, as a window if it was one |
| Presses the logo, or goes back to `/` | The home, everything minimised |
| Opens a shared link, or reloads | That page only, full |

## In scope
1. **State:** `pages-state.ts` keeps which open pages are windows; `layers.ts` learns that several pages can show at once: windows above the home, a full page above
   everything. Pages hidden behind a full page rest, as now. New tests for every row above. Sizes and places in a small file of their own, from the prototype's
   `layout.ts`, with tests: least size 360 x 280 px, first size at most 1160 x 680 px, each new window 28 px further down and right.
2. **One page element for both shapes.** A page must never be rebuilt when it changes shape, or typed text and videos start over. The same element is either part of
   the document or a window with its own scroll container. `PageScrollerContext` (step 1) tells the page which.
   - The place is kept by the paragraph at the top, not by pixels: at another width the same text lies somewhere else.
   - Fixed parts (section rail, blur at the bottom) hold to the window through the element around the scroll container.
   - Scrolling to the end of a window does not go on to the home or the browser's back swipe.
3. **The window:** title bar, eight edges and corners, shadow, front and dimmed look, from the prototype, with the dock's buttons (`.shell-btn`). While dragging, only
   `transform` changes and React does not render.
4. **Dock:** the third button. With a window in front, the dock has no window buttons, because they are on the window.
5. **The home:** `paused` only when a full page covers it or a window is on the move; no longer `inert` when only windows are open.
6. **Pages:** what still measures the screen follows the page: 80 to 100% heights (`contact.tsx`, `NotFound.tsx`, loading screen), `about.css`'s `3.3vw`, picture sizes, and
   the space at the top that clears the dock, which a window does not need. Pages listening to the keyboard (the About games) do so only when in front.
7. **Movement:** changing shape 0.45 s from where the page is to where it goes, no bounce; pressing again half-way continues from there. Minimise, close and bring back as
   now, from the window's own place. Reduced motion: at once, with a short fade.
8. **Keyboard:** the title bar takes focus and says what it does. Arrows move by 24 px, Shift and arrows resize, Enter switches between full and window, Escape minimises.
   Tab goes through the front window first.
9. **Clean-up of the plan:** step 5 marked done. The local prototype (`/lab/windows`, `/lab/buttons`) is deleted only after the owner says so; nothing of it is on `main`.

## Out of scope
- Snapping to the sides, tiling, remembering windows after a reload, more than one window of the same page.
- Windows on phones. Page content, the home's look, the About tiles. New dependencies.

## Acceptance criteria (each one checkable)
- [ ] Every row of the address table has a passing test, and is checked in the browser with one, two and five windows.
- [ ] Shrink, drag, resize from all eight sides, full again, minimise, bring back, close: by mouse, by touch on a tablet size, and by keyboard alone.
- [ ] A project with a section expanded, a font tester or playground in use and a video playing is the same after each change of shape, and the paragraph at the top
      is still in view.
- [ ] Every page (14 projects, About, contact, 404) at 360, 600 and 940 px window width: no sideways scroll, nothing cut off, rail and Deep Dive work.
- [ ] Two projects side by side: each rail follows and scrolls its own page. Only the front page reacts to keys.
- [ ] Browser window from 1920 to 700 px wide and back, with three windows open: all title bars stay reachable, windows come back as they were.
- [ ] Dragging at 1440 px: no frame over 20 ms with three windows open. Resizing: none over 34 ms on the longest project.
- [ ] A full page in front: 0 frames and 0 videos in the home and in the windows behind it, counted over 2 s.
- [ ] Full pages, dock and home are the same as on `main` at 1440 and 375 px, except for the new button.
- [ ] First-load script grows by at most 6 KB compressed. Lighthouse mobile not lower than `main`, three runs each on the same day.
- [ ] Works in Chrome and Safari, with reduced motion and without WebGL. Console clean. `scripts/check.sh` passes.
- [ ] The owner has tried it on localhost before anything is pushed.

## Order of work
1. State, sizes and their tests. Nothing visible.
2. One page as a window: shrink, full again, drag, resize, the dock's button. Shown to the owner.
3. Several windows, the home alive behind them, pages at small widths, keyboard. Shown to the owner again.

## Commands to run (paste final lines into the PR)
```bash
scripts/check.sh
```

## Edge cases
- Pointer released outside the browser while dragging; the browser resized or a page closed during a drag.
- A pop-up open in a window that is not in front; back pressed while a page changes shape.
- A page made smaller while its loading screen is still up, or when its code failed to load.
- Links inside a window to another project (About), to a new tab, and to a chapter of the same page.
- Text selected with the mouse past the window's edge; a pinch or wheel over the title bar.
- The first page came from a shared link, so the home has not started: making it smaller starts the home, with its start-up screen first.

## Not known yet
- Whether the 3D home and three windows together stay smooth on an older laptop. If not, the home stands still behind windows (the other answer to decision 1).
- Whether resizing a long project is smooth. If not, the content follows in steps while the frame moves freely.
- Safari sometimes treats fixed parts inside a scroll container differently; the rail and blur are checked there first.

## Privacy notes
- Nothing real in code, tests, commits, the PR or this file.

## Review notes (filled by /end)
- (empty)
