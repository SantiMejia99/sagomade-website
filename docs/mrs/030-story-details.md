# MR 030: Details of the Espacio Ideal story

**Status:** merged as `f58b69e` (PR 28), live 2027-01-01 · **Branch:** `main-site/story-details`
**PR title:** Espacio Ideal: every chapter shows its proof, an impact dashboard, a glass edge
**Written and built by:** orchestrator (Claude Code) · **Base:** `main` at `d617a6b` (PR 27)

## Goal
The last round on the pilot story before the next project. The phrases in the text should be easy and intentional to point at, and
what they show should be good and in the style of the page. The chapter rail takes too much room on small screens.

Second round (2027-01-01), after the owner looked: Vision, Research and Solution "feel empty" and read like the overview;
Impact should be "like a dashboard", with the improvements shown as data; the pictures should be spread through the article; the
blur at the bottom should react better and look like glass.

Third round (2027-01-01): the panel "Its own typeface" dark like the rest; the traced drawing tighter and with closed shapes; the
font playground on one screen; the two photos in Solution aligned; even distances between the sections.

## In scope
- Vision: the name in everyday fonts beside its own typeface, the words under each. Research: three findings beside one stage
  that shows what each was seen in. Solution: every claim stands with its figure or photo.
- Impact: four figures, before and after, that all look at one letter.
- The photos: one after the hero, one after Process, two in Solution.
- `glass-edge.tsx` in place of `progressive-blur.tsx`, on all projects from 1024 px.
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
- [x] The font playground fits the screen under the site's bar, from a phone (390 x 664) to a large display.
- [x] No number on the dashboard is invented: letters, lines and sizes come from the font file, the likeness to Arial was measured.
- [x] The glass does not cost frames, goes away at the end of a page, and is a plain fade in a small window.

## Commands
`scripts/check.sh`

## Privacy notes
Nothing beyond what the page already shows.
