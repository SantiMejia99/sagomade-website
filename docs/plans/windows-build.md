# Plan: build the windows, dock and launcher into the site

**Status:** all five steps are live since 2027-01-01. Approved by the owner on 2026-12-29, with all six recommendations below. Covers section 1 of `experience-redesign.md`. Each step
becomes its own brief in `docs/mrs/` and its own PR. The owner sees each one on localhost before anything is pushed.

The design is settled in the prototype (`/lab/windows`, notes in `src/features/windows/NOTES.md`): pages fill the screen, the logo and dock
grow out of its top corners behind a hairline and shrink at rest, search is last in the dock, hovers use the logo's stripes, and the logo's
own hover is Swap. The prototype was never pushed and was deleted on 2027-01-01, after step 5; the owner's computer keeps it in the history of
the local branch `claude/relaxed-mclean-dbd9d4`.

## Rule for addresses
**The address always names the page in front.** `/` means the home is in front. This one rule decides everything else:

| Visitor does | Result |
|---|---|
| Opens, or switches to, a page | Its address, one new step in the browser's history |
| Minimises or closes the front page | The address of the next open page, or `/` |
| Presses back or forward | The page of that address comes to the front; it opens again if it was closed |
| Goes back to `/` | Open pages are minimised to the dock, not closed |
| Opens a shared link, or reloads | That page only, full size |
| Opens an unknown address | The 404 page, full size, with the dock |

## Steps

### 1. Pages that work in any container (merged 2026-12-29, PR 13): brief `docs/mrs/017-pages-any-container.md`
- `projects-page.tsx`: follow the scroll container it is in, not `window`; find its headings through refs, because two open projects share the
  same ids; watch its own content for size changes, not `document.body`.
- `about.tsx` (months), `chapter-scrubber.tsx` (card side) and the pages' `md:`/`lg:` classes: follow the container's width.
- `image.tsx`: `sizes` follows the container's width.
- `App.css` limits `#root` to 1280 px with 32 px padding. That moves into the pages, so a page brings its own margins wherever it is shown.
- Home grid: two props, `onOpen(id)` and `paused`; listen for presses on its own element, not `window`. `paused` stops videos and movement but
  keeps the cards; the grid's "tab is hidden" path removes them all, which would show while a page is still opening. A new home must offer the
  same two props, so either home fits.
- **Done when:** screenshots of all pages at 1440, 1068 and 375 px match the version before.

### 2. New logo, dock and search (merged 2026-12-29, PR 16): brief `docs/mrs/018-logo-dock-search.md`
- Replaces `NavigationMenu.tsx`: hairline corners, small logo with Swap, dock with About and Search, Cmd/Ctrl + K. Pages still open as they do today.
- **Done when:** every page is reachable by mouse, touch and keyboard, and nothing hides behind the corners at 375 px.

### 3. One button style (merged 2026-12-31, PR 24): brief `docs/mrs/027-button-style.md`
- The buttons in the project pages, their pop-ups and the typeface tester share one component. The owner replaced the prototype's stripes: a thin outline at
  rest, and pixels that come from it and build the button on hover.

### 4. Pages open over the home (merged 2026-12-30, PR 23): brief `docs/mrs/024-pages-over-home.md`
The brief replaces two points below: the front page keeps scrolling the document, and the loading screen (PR 20) is part of how a page opens.
- `Layout.tsx` becomes the shell: home stays alive behind, pages open full, minimise to the dock, close. Addresses follow the rule above.
- Home is paused whenever a page covers it. After a shared link, home loads only when the visitor first goes there.
- After opening, the page's scroll area takes focus. In the prototype the window does, so Page Down and Space do nothing.
- Remove the internal React Router workaround (`UNSAFE_NavigationContext`), the heading id workaround and the fake scroll events.
- Each page sets its own browser title. Pixel transition: see decision 1.
- **Done when:** every row of the address table works, also on a real iPhone and Android phone, where pages now scroll inside the shell
  (check the address bar, back swipe and pull to refresh).

### 5. Small windows (merged 2027-01-01, PRs 26 and 27): brief `docs/mrs/029-small-windows.md`
- Shrink, drag, resize, stacking and the keyboard controls from the prototype. Then delete `/lab/windows` and what is unused.

Steps 1 to 3 are useful even if the rest is never built. Steps 4 and 5 can each be undone by reverting one PR.

## Order with the other work
- PR 11 (content cleanup) first: it changes `projects-page.tsx`, `image.tsx` and `index.css`, which step 1 also changes.
- The sidebar (010) and step 1 both change `chapter-scrubber.tsx`: one after the other, not at the same time.
- Automatic checks (011) before step 4, so the address rule gets tests. The repo has none today.
- The loading language (section 7 on the local branch `main-site/redesign-plan`) decides how pages open and close. Choose it before step 4.
  That branch numbers the windows build 017+; brief numbers are given when each step starts.
- The home (today's grid or the galaxy) is independent, through the two props in step 1.

## Limits
Measured 2026-12-29 unless noted.

| What | Today | Limit |
|---|---|---|
| Lighthouse mobile, home / project 1 | 94 / 90 (local, after MR 008) | not lower |
| Layout shift, project 1 desktop | 0 | under 0.1 |
| Added code, compressed | prototype: 18 KB script, 3 KB styles (development build) | 25 KB together |
| Dock images | 14 files, 95 KB together | load only when the dock or search shows them |
| Home videos playing behind a full page | 42 in the prototype | 0 |

Every step also works by keyboard and with reduced motion, and passes `scripts/check.sh`.

## Decisions (all approved by the owner, 2026-12-29)
| # | Question | Decision |
|---|---|---|
| 1 | Keep the pixel wipe between pages? | No. Pages grow out of what was clicked; the wipe would hide that |
| 2 | Going back to the home: minimise or close the page? | Minimise, so nothing is lost |
| 3 | Is the small logo with 8 stripes right? | Yes at this size; keep the original for large uses |
| 4 | Which keys wake the bar? | All except arrows, Space, Page Up/Down, Home and End, which are for reading |
| 5 | Favourites in the dock when nothing is open? | No, open pages only |
| 6 | New button style on the whole site? | Yes, step 3 |

## Not included
Remembering open pages after a reload, snapping windows to the sides, page descriptions for search engines (011), and any change to the home.
