# MR 024: Pages open over the home

**Status:** approved by the owner 2026-12-30, both decisions as written; starts when PR 20 is merged · **Branch:** `main-site/pages-over-home` · **PR title:** Open pages over the home and minimise them to the dock
**Written by:** builder session, for the owner · **Built by:** builder session (Claude Code)
**Base:** `main` with PR 20 (project loading screen) merged. Both change how a page opens, so this one is not started before that.

## Goal
Step 4 of `docs/plans/windows-build.md`. The home stays alive behind the pages. A page opens over it at full size, can be put away in the dock and comes
back exactly as it was left. Small windows (shrink, drag, resize) are step 5.

## What visitors get
- **Opening:** the page grows out of the project that was clicked and fills the screen. Opened from search or the dock, it grows from there.
- **Dock:** minimise and close, About, the open projects as small pictures, search last. A small square marks the page in front. Names show on hover.
- **Minimise** (button or Escape): the page shrinks into its picture in the dock. Pressing the picture brings it back at the same place, with whatever was
  opened or typed in it.
- **Logo:** puts every open page away and shows the home, still where the visitor left it.
- **Search** lists the open pages first, so Cmd/Ctrl + K and Enter goes back to the previous page.
- **Phones:** pages slide up from the bottom. Close is in the dock; the logo and the back gesture put the page away.

## Decisions for the owner
| # | Question | Written into this brief |
|---|---|---|
| 1 | The plan has pages growing out of what was clicked, but the new loading screen (PR 20) covers the whole screen. How do they go together? | The terminal is on the page that grows: a dark page grows out of the project, types its lines while it grows, then lifts. Same words and time limits as PR 20. A page that is already open comes back without the terminal |
| 2 | A 320 px phone has room for one more button beside the logo, a 375 px phone for three. Where do the open pages go? | Close takes that room. On phones, open pages are at the top of search, not in the dock |

Decided with the plan on 2026-12-29: going home minimises, no pixel wipe, open pages only in the dock.

## Addresses
The address always names the page in front. The logic is one pure function (`pages-state.ts`), driven by the router's location, with a test for every row.

| Visitor does | Result |
|---|---|
| Opens, or switches to, a page | Its address, one new step in the browser's history |
| Chooses the page already in front | Nothing |
| Minimises or closes the front page | The page that was behind it, or `/`; one new step |
| Presses the logo | `/`, every page minimised |
| Goes back or forward to a page | That page in front; opened again if it was closed |
| Goes back or forward to `/` | The home, pages minimised, not closed |
| Opens a shared link, or reloads | That page only, full size. The home loads when the visitor first goes there |
| Opens an unknown address | The 404 page with the dock. It gets no picture in the dock |
| Cmd/Ctrl-click or middle click | A new tab, as now |

## In scope
1. **`src/features/shell/`**: `pages-state.ts` and its test; an `OpenPages` component that shows them; the dock's window buttons, open pages and names, from the
   prototype (local branch `claude/relaxed-mclean-dbd9d4`). `App.tsx` and `Layout.tsx` become the shell: the home behind, pages in front.
2. **Scrolling stays with the browser.** The home is already fixed to the screen and has nothing to scroll, so the page in front can keep scrolling the
   document as today. This changes the plan, which moved scrolling inside the shell and called phones the main risk. The address bar still folds away, and Space,
   Page Down, find and tapping the status bar keep working. Only step 5's small windows will scroll inside.
   Each page's place is saved when it leaves the front and restored before it is seen, also on back and forward.
3. **Hidden pages** use React's `<Activity mode="hidden">` (in the installed React 19.2): what was typed or opened is kept, timers and listeners stop.
   Playing videos are paused separately. A page's pop-up closes before the page leaves the front.
4. **The home** (`src/features/galaxy/`) stays mounted and gets two props, `onOpen(id)` and `paused`. Not `<Activity>`: that would tear down the 3D scene.
   - `paused`: no frames and no videos, last picture kept, not reachable by keyboard. Starts when a page fully covers it, ends before one uncovers it.
   - `GalaxyEngine.opening` is set on the first opening and never cleared, because today the home is destroyed after it. Left as is, the second click on a
     project would do nothing.
   - `galaxy-stage.tsx` zooms out whenever the address changes. Alive behind pages, it would do so after every visit. It must react to the logo only.
   - It comes back at the zoom level it had before the click (`lastPlace` does this today by rebuilding).
   - A resize while paused clears the canvas: draw one frame before showing it. If the browser drops the 3D context meanwhile, rebuild it instead
     of falling back to the plain list.
5. **Loading screen** (PR 20): grows from a point instead of fading in (decision 1); tracks each open page, not one page; ready, failed, retry and skip as they are.
6. **Movement:** opening about 0.35 s, inside PR 20's limits (first opening lifts within 0.9 s of the click, others 0.45 s). Minimising about 0.4 s, closing
   faster. No bounce. Pressing something else half-way continues from where things are. Back and forward change at once, as now. Reduced motion: a short fade.
7. **Focus** goes to the page when it opens, and to its picture in the dock, or search, when it is put away. Everything behind the front page is `inert`.
8. **Tests:** `node --test` runs `pages-state.test.ts` from `scripts/check.sh`. Node 22 reads TypeScript itself, so there is no new dependency.

## Out of scope
- Shrink, drag, resize and stacking (step 5); the button style of the pages (step 3); remembering open pages after a reload.
- How the home and its start-up screen look. Page content, the About tiles (being changed in another session), page titles and share pictures.
- New dependencies.

## Acceptance criteria (each one checkable)
- [ ] Every row of the address table has a passing test, and is checked in the browser, also with three pages open.
- [ ] Two different projects opened one after the other from the home, both by click; the home is at the same place and zoom after each.
- [ ] A project scrolled half-way, with a section expanded and text typed in the type tester, is the same after minimising, opening another page and coming back.
- [ ] A page covers the home: 0 frames drawn and 0 videos playing in the home, counted over 2 s (today's home draws 60 a second). Hidden pages do no work
      per frame either.
- [ ] Opening, minimising and closing at 1440 px: no frame over 25 ms on a page loaded before. Click to lift within 0.9 s the first time and 0.45 s after.
- [ ] One tap, one click or keyboard alone reaches: open, minimise, close, bring back, home, search. Escape in search, a pop-up or the project list closes only that.
- [ ] 320, 375, 820 and 1440 px: logo and dock never overlap, with 1 and with 16 pages open. When the pictures do not fit, that part of the dock scrolls sideways.
- [ ] iPhone simulator: address bar folds, back swipe, no pull-to-refresh by accident, phone turned sideways, 14 projects opened in a row without a reload.
- [ ] A shared project link downloads no 3D code and no home videos. First-load script grows by at most 12 KB compressed.
- [ ] Inside the pages nothing moves by more than 1 px against the build before, at 1440 and 375 px.
- [ ] Lighthouse mobile on the home and project 1, three runs each on the same day, not lower than `main`. Layout shift under 0.1.
- [ ] Works in Chrome and Safari, with reduced motion and without WebGL (the plain list). Console clean. `scripts/check.sh` passes.
- [ ] The owner has tried it on localhost before anything is pushed.

## Order of work
1. Address logic and its tests.
2. Home stays alive, pages over it, scroll places. No movement yet; all address checks pass here.
3. Dock and search.
4. Movement and the loading screen. Shown to the owner.

## Commands to run (paste final lines into the PR)
```bash
scripts/check.sh
```

## Edge cases
- Double click on a project; a click on another project while one is opening; back pressed while opening or minimising.
- Page code that fails to load while another page is open: closing it returns to that page.
- Project to project from About or search; the same project opened twice (one page, brought to the front).
- An unknown project id; `/lab/galaxy` still leads to the home; `?boot` still starts the start-up screen.
- First visit through a shared link, then the logo: the start-up screen plays then, as it does today.
- Browser window resized, or phone turned, while pages are minimised.

## Not known yet
- Whether 14 open projects are too much memory for a phone. If so, the oldest keep only their place, not what was typed in them.
- Safari's page-back swipe shows its own picture of the previous page; whether that looks right over a home that stays alive has to be seen on the device.

## Privacy notes
- Nothing real in code, tests, commits, the PR or this file.

## Review notes (filled by /end)
- (empty)
