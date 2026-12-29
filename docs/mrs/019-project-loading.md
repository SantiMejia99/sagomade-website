# MR 019: Project pages load like the boot screen

**Status:** prototype, for the owner to look at on localhost · **Branch:** `main-site/project-loading` · **PR title:** Open project pages with the terminal loading screen
**Written by:** orchestrator · **Built by:** `implementer` agent
**Base:** `main` with `main-site/galaxy-home` (PR 15) merged in, because the boot screen lives there. Not mergeable before PR 15.

## Goal
Opening a project should feel like the same computer that booted the site. Today a random pixel wipe (1.2 s, fixed) is followed by a one
second slide-up, whether or not anything is loading.

## The design
One component replaces the pixel wipe behind the same handle (`transitionRef.current.navigate(fn, color)`), and is the `Suspense` fallback too.
It looks like `boot-screen.tsx`: same black, font, sizes, position, label dots, cursor and opening. Share its CSS; do not copy it.

**Opening a project (first time in this visit)**
```
> OPEN RUN, RIDE OR WALK
Project ........ 07/14
Year ........... 2022
Page ........... OK
Picture ........ OK█
```
- The dark comes in fast (about 120 ms). As soon as it is opaque the navigation runs, so the real page loads underneath.
- The command types itself, at most about 260 ms however long the title is. Then the lines, about 60 ms apart.
- `Page` turns OK when the project page's code has arrived and mounted. `Picture` turns OK when the first picture on the page is decoded.
  Until then the line ends in the blinking cursor. Nothing says OK before it is true.
- Then the text cuts and the dark lifts with the boot screen's own opening (520 ms, same easing). The page is already in place: the
  1000 ms slide-up of the project's first section goes.
- With everything cached: dark lifts no later than 900 ms after the click. A slow connection holds at most 4 s for the picture (the boot
  screen's `waitMs`), then opens anyway. There is no limit on waiting for the page itself.

**A project already opened in this visit, and every other page (home, About, contact, 404)**
Only the command line (`> OPEN …`, `> HOME`, `> ABOUT`): lifts within 450 ms when ready.

**Arriving on a shared project link, first page of the visit:** the boot screen's logo and `Display` line first, then the project lines. Same
timings as the boot screen's opening lines. Once per visit.

**Page code fails to load:** `Page ........... Not loaded`, then `> PRESS ANY KEY TO TRY AGAIN`, which reloads the address.

## Rules
- Any key press or tap skips the show, but never opens onto a page that is not mounted. A modifier key alone does not count.
- Browser back and forward: no screen unless the page's code is still loading.
- Going to the home when the home is about to boot: only the dark, then the boot screen takes over. Never two terminal texts in a row.
- Reduced motion: no typing and no fades. If the page is ready within 200 ms nothing shows; otherwise all lines at once until ready.
- `role="status"` with one short label; the text is hidden from screen readers. Keyboard focus is not trapped.
- A second click during a transition is ignored, as now. The handle also offers `isShowing()`: PR 16 (`main-site/logo-dock-search`) uses it.
- All times and words in one config object with comments, like `BOOT`. The owner will tune them.

## In scope
`src/components/PixelPageTransition.tsx` (replaced; delete it), `Layout.tsx`, `boot-screen.*` (only to share styles or pieces),
`projects-page.tsx` (the ready signal, the slide-up), one or two new files, and stale mentions of the wipe in comments.

## Out of scope
- How the boot screen on the home looks or behaves. It must stay pixel identical.
- The galaxy, the navigation, data files, dependencies. Callers of `navigate` stay unchanged, so PR 16's callers work too.
- PR 16 resets the scroll position in `Layout.tsx`. If a project opens part-way down here, fix it the same way
  (`useLayoutEffect`, not on back or forward) so the two merge easily.

## Acceptance criteria
- [ ] Measured from the click in a production build, cached: first open lifts at 900 ms or less, repeat open at 450 ms or less.
- [ ] With slow page code and with a slow picture, `Page` and `Picture` turn OK only after the fact (delay the requests and log both times).
- [ ] No image is downloaded twice, and none is downloaded that the page would not have asked for.
- [ ] Keys, taps, double clicks, back, forward, a shared link, an unknown project id and a blocked page chunk all end on a usable page.
- [ ] 375 px wide: the longest title does not break the layout.
- [ ] `scripts/check.sh` passes.

## Privacy notes
- Nothing real in code, tests, commits, the PR or this file.

## Review notes (filled by /end)
- Diff read in full by the orchestrator. `App.tsx` was not on the scope list: plain `lazy()` holds its fallback for 300 ms, which broke the 450 ms limit.
- "Lifts" is when the dark starts to open; it is gone about 520 ms later.
- `gsap` has no user left in `src/` here, but stays in `package.json`: removing it is a separate step.
- `Layout.tsx` will conflict with PR 16: keep its `Shell`, put `PageSlot` inside it and `LoadingScreen` after it.
