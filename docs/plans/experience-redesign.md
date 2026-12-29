# Plan: the Sago Made experience

**Status:** proposal, not approved. **Asked by the owner:** 2026-12-28. Nothing here is built until the owner approves that part
(design changes need approval first, see `AGENTS.md`). Each row of the order table becomes its own brief in `docs/mrs/`.

## What the owner asked for
- **Navigation** that feels like an operating system: pages open as windows, a launcher like Spotlight, open windows kept in a dock.
  When not in use it must not leave the screen (the logo stays visible); it shrinks smoothly toward the corners instead.
- **Project sidebar** tighter, and not so close to the text on hover.
- **Project pages** that read like a Medium article but tell a story: interactive, unique per project, still professional and organized,
  keeping the site's current elements.
- **Research, problem and process graphics** as SVG or code, subtly animated, with hover or interaction. Figma sources available.
- **Home** as a retro fish-eye view of "my brain": depth, zoom out to categories and into projects like a galaxy, project information on
  the project instead of beside it, and much smoother scroll and drag.

## What the code says today
- Sidebar: at a 1350 px window the rail ends at 80 px (24 px inset + 56 px peak tick) and the text starts at 83 px. The 260 px hover card
  therefore always covers text; the empty margin only fits it from about 1900 px wide.
- Graphics: all 14 Problem images are one layout (icon, label, sentence; 5 or 6 items) and all 14 Process images are one timeline layout.
  Two components fed by data can replace 28 images. As images, the text shrinks on phones and is invisible to search and screen readers,
  and the timeline's dark grey text is hard to read.
- Home: every visible card is its own `<video>` with a mask, two animations and its own transform. The same 14 clips repeat across
  dozens of players.
- `three` and `@react-three/fiber` are installed and only used by the unwired retro intro.

## Proposal

### 1. Windows, dock and launcher
- Home stays alive in the background. Projects, About and Contact open as windows above it: drag, resize, minimise, full screen, close.
- Every window keeps a real address (`/projects/1`), so links, the back button and search still work. A shared link opens full screen.
- Launcher on **Cmd/Ctrl + K**, plus a visible button. macOS keeps Cmd + Space for itself, so a website never receives it.
- Idle state: the logo settles small in the top-left corner and the dock small in the top-right. Moving toward them, or pressing a key,
  brings them back. Nothing leaves the screen.
- Phones: windows become full-screen sheets, and the dock becomes a simple switcher.
- Minimised windows stop rendering but remember their scroll position.

### 2. Sidebar
- Shorter ticks, tighter rows, closer to the screen edge. On hover show a one-line section title instead of the card; show the full card
  only where the margin has room for it.

### 3. Project stories
- One shared set of building blocks: a narrow reading column, full-width images, pinned scenes that change as you scroll, side notes,
  before and after, pull quotes. Content stays in data files.
- One signature moment per project. Starting ideas, all for the owner to change:

| Project | Idea |
|---|---|
| Consultation notice | Before/after slider and a "read it with low vision" switch |
| Espacio typeface | Letters drawn from their construction lines, next to the existing type tester |
| Wine | Label turning around the bottle as you scroll |
| Burlington beer | Single lines drawing themselves into each animal |
| Autonomous desk | Move the artwork pieces around the desktop |
| POSS magazine | Turn the pages |
| Run, Ride or Walk | A route that draws across the shirt at three speeds |
| Green Standards Toolkit | Switch layers of the isometric drawing on and off |
| Mapping tote | Pan the map, then fold it into the bag |
| Paradigm Shift | Pull the poster apart into its layers |
| Espacio catalogues | Show and hide the grid behind a spread |
| Espacio website | A small working browser inside the story |
| 25 Years | Scroll through the years as the squares turn |
| Biglieri rebrand | Watch a plain document format itself |

### 4. Graphics as components
- `ProblemGrid` and `ProcessTimeline`, real text plus SVG icons. Bars draw in on scroll; hovering a step highlights it and its months.
  On phones the timeline becomes a vertical list. Research graphics differ per project and are handled one at a time.

### 5. Home as a galaxy
- One canvas (WebGL) instead of dozens of video players: each clip is decoded once and shared, and the fish-eye becomes a real lens.
- Three levels: all categories, one category, one project. Scroll or pinch to travel, drag to look around.
- Project information appears on the project itself.
- A plain list of the same projects for keyboards, screen readers and people who ask for reduced motion.
- Keep the current CRT glass, scanlines and typing readout.

## Order, and why
| Step | What | Why here |
|---|---|---|
| 008 | Performance | in progress |
| 009 | Content fixes and cleanup | approved |
| 010 | Sidebar | small and independent |
| 011 | SEO, then automatic checks | approved; protects everything after it |
| 012 | Graphics as components | needs the Figma files; independent of the rest |
| 013 | Prototype: windows and dock | throwaway preview for the owner to judge |
| 014 | Prototype: galaxy home | same; includes a measured smoothness comparison with today |
| 015+ | Build windows, then home | windows come before stories because scrolling happens inside the window |
| after | Story blocks with one pilot project, then the other 13 | the pilot proves the format before it is repeated |

## Limits every step keeps
- Mobile Lighthouse performance does not drop below the score after MR 008; layout shift stays under 0.1.
- Heavy code (3D) loads after the first paint and only where it is used.
- Everything works with a keyboard and with reduced motion.

## Needed from the owner
1. Figma links for the Problem, Research and Process graphics, including the correct pair for Run, Ride or Walk (it shows the wine project's).
2. Project categories for the galaxy. Draft: Brand, Type, Print and Editorial, Packaging, Product and Apparel, Digital.
3. The pilot project for the story format.
