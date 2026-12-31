# MR 028: Espacio Ideal told as an article

**Status:** direction approved by the owner on 2026-12-31, after six rounds on localhost; built, not pushed · **Branch:** `main-site/story-espacio-ideal`
**PR title:** Tell Espacio Ideal as an article you can play with
**Written and built by:** orchestrator (Claude Code), with the owner · **Base:** `main` at `edf80de` (PR 24)

## Goal
The project pages become articles that are alive and interactive with a purpose, each one unique. Project 2 is the pilot; the other 13 follow one by one. Its graphics come from the
owner's Figma file and are rebuilt as live SVG instead of pictures of them.

## The page
| Part | What it does |
|---|---|
| Opening | Title and categories beside the whole first picture, on the grid of the chapters; it fits one screen |
| Overview | Text that lights up word by word as you read on |
| Chapters | Title beside the text; the owner's own chapter names and text |
| Key phrases | 24 underlined phrases in the running text. Pointing at one, tapping it or reaching it with Tab moves its letters and shows a small moving picture of what it means |
| Deep Dive | One small `PageButton` under the title of The Vision, Research & Insights, Solution and Impact; the bold words in the pop-up react too |
| Problem | Six icons that always move, and do something more when pointed at |
| Research | The architect's sketch beside the letters being drawn, in dark and light |
| Process | Six months as a calendar; pointing at a month lights up the work of that month |
| Solution | The alphabet, and a place to try the typeface: weight, lines, tracking, on black or on paper |
| Chapter rail | On this page at every width, phones included |

## Decisions by the owner
| Question | Decision |
|---|---|
| Opening | "Read". No big initial, no picture reveals |
| Deep Dives | Small buttons in their own chapters, not one block at the end |
| Renting against owning, as a graphic | No |
| Width and spacing | One width for the whole page, and the text uses all of it, so that both sides weigh the same; three vertical distances, everywhere the same |
| Text | 16 px everywhere, the size of the project details. No widows |
| Chapters on a laptop | On the four columns of the project details: the title, and the points side by side. One column would be 115 letters across at this size |
| Playground | After the "Variable Type Specimen" sample on 21st.dev that the owner chose; written from scratch, nothing copied in |

## In scope
1. `src/features/story/`: `Chapter`, `Telling` (the phrases) and `story.css` are shared by every story; `espacio-ideal/` holds what is only this project's.
2. `projects-page.tsx`: a project listed in `STORIES` shows its story, loaded as a chunk of its own; every other project shows the page it had.
3. `chapter-scrubber.tsx`: a finger can slide along the rail, and the rail lets go of its label after a touch.
4. `detail-dialog.tsx`: optional `children` in place of the item's text.
5. One typo in the text of project 2: "it's" to "its".

6. `tie.ts` keeps the last words of a text together in every browser; `text-wrap` does the rest where it is known.

## Out of scope
- The other 13 projects, wording, new dependencies.

## Acceptance criteria (each one checkable)
- [x] 340 to 1920 px: no sideways scroll, no text cut off.
- [x] Every phrase shows its picture fully on screen at 390 and 1440 px, by mouse, tap and Tab; in the pop-up the pictures stay inside it.
- [x] No text ends in a line with one word, or with less than a fifth of the width: page and pop-ups, nine widths from 340 to 1920 px.
- [x] The first picture is whole on the first screen, from 340 x 640 to 1920 x 1000 px.
- [x] Every chapter in the rail lands at its beginning, from above and from below.
- [x] Scrolling the whole page keeps 60 frames a second; nothing runs while out of sight.
- [x] Reduced motion: nothing moves by itself; the pictures still appear.
- [x] The other 13 projects are the same as on `main` at 390 and 1440 px.
- [x] Safari on an iPhone (simulator, iOS 18.6): opening, phrases, pop-up, rail, playground (drag, styles, typing).
- [ ] Safari on a Mac, Firefox, a real phone.
- [ ] The owner has seen the finished branch before anything is pushed.

## Commands to run (paste final lines into the PR)
```bash
scripts/check.sh
```

## Open
- `src/components/ui/font-playground.tsx`, the old typeface tester, is no longer shown anywhere: project 2 was the only page that had it. Remove it once the owner agrees.

## Privacy notes
- Nothing real in code, tests, commits, the PR or this file.

## Review notes (filled by /end)
- (empty)
