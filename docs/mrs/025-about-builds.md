# MR 025: About leads with what he builds

**Status:** built, waiting for the owner to merge · **Branch:** `main-site/about-builds` · **PR title:** About: playable products, an interactive sentence and a livelier typeface
**Written by:** orchestrator · **Built by:** orchestrator, as a prototype the owner steered on localhost over five rounds
**Base:** `main` at `48dd9f6`.

## Goal
About should open with the owner's current work, design and code together, and its tiles should feel alive. He also asked for a typeface tile that is
fun to use, games a visitor can play, and tiles that adapt to every width instead of leaving gaps or squeezing.

## The design (settled on localhost, do not redesign)
- **Intro:** one sentence about what he can do, by category. Each underlined word has its own small animation that comes out of it on hover, focus or first tap. The other words stay
  readable with a softer underline. Design words open a project; code words switch the game.
- **What I'm building:** one small game per product on one board of squares. It plays itself; an arrow key over it takes over, like a controller. Escape, 8 seconds without a key or a press elsewhere
  gives it back. A finger slides on the board. No button in the middle, and the mouse does not steer.
- **A typeface I drew:** letters as solid pieces with gravity in five directions, to throw, shake and type.
- **Code toolbox:** a tower of the tools he builds with. **When I build:** commits by hour. **This site:** its own build, run again.
- No focus frame around a widget while it is used with mouse or keys. It shows for people who move with the Tab key.
- Product names on the page: Match Point, Finance app, sago-kit, sagomade.com. The owner chose the real names.

## Scope
`src/features/about/`, About's search words in `src/features/shell/pages.ts`, its line in `README.md`, and these docs. No new packages.

## Out of scope
Home, project pages, the dock, the loading screen (MR 019), the search description of About in `src/lib/page-meta.ts`.

## Acceptance criteria
- [x] No sideways scroll and nothing cut off from 340 to 1920 px.
- [x] Every game plays itself for ten minutes on six board shapes and can be lost and restarted.
- [x] Arrow keys scroll the page unless the mouse was moved onto the board, a game is in hand or the board has the focus.
- [x] Reduced motion: nothing moves until it is pressed; a word shows a still picture.
- [x] `scripts/check.sh` passes.

## Privacy notes
Product names, one-line descriptions, tools and commit counts by hour are public by the owner's decision. No client is named. Best scores stay in the visitor's own browser.

## Review notes (filled by /end)
- (empty)
