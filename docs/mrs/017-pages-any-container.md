# MR 017: Pages that work in any container

**Status:** built, waiting for the owner to look on localhost; not pushed · **Branch:** `main-site/pages-any-container` · **PR title:** Let pages and the home grid run inside any container
**Written by:** builder session, for the owner · **Built by:** builder session (Claude Code)

## Goal
Project pages, About and the home grid assume they own the whole browser window. Remove that assumption, so step 4 of
`docs/plans/windows-build.md` can show them inside the new frame. Visitors must see no difference.

## In scope
1. **Page context**, new `src/lib/page-frame.tsx`:
   - A React context with the page's scroll container, `HTMLElement | null`. No provider means `null`: the browser window, as today.
   - `usePageWidth()`: the container's width, or `window.innerWidth` without one. Updates on resize.
   - `PageFrame`: an outer full-width element with `container-type: inline-size`, and an inner one with the limits `#root` has today
     (`max-width: 1280px`, 32 px padding, centred). Used by project pages, About, Contact and the 404 page.
2. **`src/App.css`**: remove the `#root` rule, now in `PageFrame`.
3. **Breakpoints in the pages**: replace `sm:`, `md:`, `lg:` and `xl:` with container versions at the same widths: `@min-[40rem]:`, `@min-[48rem]:`,
   `@min-[64rem]:`, `@min-[80rem]:`. Not Tailwind's `@md:` and so on, which mean other widths. The `container` class also reads the screen; in the
   pages it never takes effect, because `#root` is always narrower, so use `w-full`.
4. **`projects-page.tsx`**:
   - Headings get `data-section` instead of `id`, and are looked up inside the page's own element. Nothing links to the ids today.
   - The current section and "near the end" are worked out from the scroll container, with the same 33%, 72% and 160 px rules.
   - Size changes are watched on the page's own element, not `document.body`.
   - The rail and the bottom blur stay `position: fixed` but sit outside the container element, because some browsers hold fixed children to a
     container. They show from 1024 px by `usePageWidth()`; the rail's inset still changes at 1280 px.
5. **`chapter-scrubber.tsx`**: the card picks its side from the page's edges, not the screen's.
6. **`about.tsx`**: the number of months follows `usePageWidth()`, same steps (560, 900, 1280).
7. **`image.tsx`**: without a provider `sizes` stays exactly as it is; with one, it uses the page's width.
8. **Home grid** (`infinite-playground-grid.tsx`):
   - `onOpen?(id)`: called instead of navigating. Without it, today's page transition runs.
   - `paused?`: videos and movement stop, cards stay. Do not reuse `isPageVisible`: it empties the grid (`if (!isPageVisible) return []`).
     The tab-visibility and focus handlers must not start a paused grid again.
   - `pointerdown` is heard on the grid's own element. Move and release stay on `window`, so a drag can leave the grid.

## Out of scope
- The frame, logo, dock, search, windows and button style (steps 2 to 5), and the prototype, which is not on `main`.
- `LoadingScreen-v2.tsx`, `NavigationMenu.tsx`, the page transition, the sidebar's look (MR 010), page text and data.
- New dependencies.

## Acceptance criteria (each one checkable)
- [x] `/projects/1`, `/projects/2` (type tester), `/projects/13` (code block), `/about`, `/contact` and an unknown address, at 375, 700, 820, 1068, 1300, 1440 and
      1700 px: position and size of every heading, image and button within 1 px of the build before. Paste the counts into the PR.
- [x] Width of `<main>`, measured 2026-12-29: 311, 636, 756, 1004, 1216, 1216, 1216 px at those sizes (Contact: 1024 px from 1300 up).
- [x] The rail follows the page and each tick scrolls to its section, including the last one.
- [x] A phone at 375 px picks the same image files as before.
- [x] Home: drag, click, tap twice and keyboard Enter open a project as today. One intended difference: pressing on the navigation no longer drags the grid.
- [x] Temporary local check, not committed: two project pages in two 700 px scroll boxes. Each rail marks and scrolls only its own page, and the
      layout is the 700 px one on a wide screen.
- [x] Temporary local check: `paused` leaves 0 videos playing with every card still visible, also after switching tabs and back.
- [x] Console clean. `scripts/check.sh` passes.

## Commands to run (paste final lines into the PR)
```bash
scripts/check.sh
```

## Edge cases
- Sizes exactly at a breakpoint; browsers with always-visible scrollbars (App.css hides the page's own).
- The home and its loading screen no longer sit inside `#root`'s padding: confirm neither moves.
- `DetailDialog` opens in a portal outside the page, so it keeps following the screen. That is intended.

## Privacy notes
- Nothing real in code, tests, commits, the PR or this file.

## Review notes (filled by /end)
- Show the owner on localhost before pushing.
- Built differently from the scope above:
  - The context is in `src/lib/page-scroller.ts` and the wrapper in `src/components/PageFrame.tsx`, so hot reload works for both.
  - `usePageWidthStep(steps)` replaces `usePageWidth()`: it renders again only when a step is crossed.
  - Scope item 3 was wrong that the `container` class never takes effect. It narrows project pages and About between 640 and 767 px and between
    960 and 1023 px. A small `page-column` utility in `src/index.css` keeps those steps, measured on the page. Contact has its own smaller limit.
  - The two-box check used 700 px boxes for the layout and 1100 px boxes for the rails, because rails only show from 1024 px.
