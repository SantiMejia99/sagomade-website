# MR 030: Details of the Espacio Ideal story

**Status:** built, the owner looks at it on localhost · **Branch:** `main-site/story-details`
**PR title:** Espacio Ideal: better pictures in the text, no chapter rail on tablets and phones
**Written and built by:** orchestrator (Claude Code) · **Base:** `main` at `bca960a` (PR 25)

## Goal
The last round on the pilot story before the next project. The phrases in the text should be easy and intentional to point at, and
what they show should be good and in the style of the page. The chapter rail takes too much room on small screens.

## In scope
- `src/features/story/`: the phrases and their pictures, the project details, the problems.
- `projects-page.tsx`: the chapter rail shows from a page width of 1024 px, for a mouse only. This holds for all projects.

## Out of scope
- The other stories. The text of the project.

## Acceptance criteria
- [x] No rail on phones and tablets, upright or on their side; it is there on a laptop.
- [x] 24 phrases on the page, 24 different pictures, all in one card with a line that says what it shows.
- [x] A mouse that only passes shows nothing; one that rests does; one that slips off and comes back keeps the picture.
- [x] A phrase can be pointed at over the whole height of its line. Escape closes the picture and not the page.
- [x] No widows and no sideways scroll from 340 to 1920 px; 60 frames a second; reduced motion respected.
- [x] The other 13 projects keep their layout and text.

## Commands
`scripts/check.sh`

## Privacy notes
Nothing beyond what the page already shows.
