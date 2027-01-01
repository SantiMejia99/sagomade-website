# Handoff to the next session

**Written:** 2027-01-01 · **By:** orchestrator (Claude Code) · **Project:** sagomade-website

## State
- Just finished: MR 030, the Espacio Ideal story (PR 28, `f58b69e`), merged and live. Case (a): merged, next known.
- `main`: clean. `scripts/check.sh` passes: lint (2 old warnings), 34 node tests, type-checking build, privacy scan.
- Open PRs: none. Windows, dock and launcher are finished and live (PRs 16, 19, 23, 24, 26, 27).
- Live: www.sagomade.com.

## Next MR
- Title: the Consultation notice story (project 1), MR 031, branch `main-site/story-consultation-notice`.
- Brief: not written. First show the owner a direction on localhost; write the brief from what they choose.
- Content: project `"1"` in `src/data/projectData.json`; 9 pictures in `public/projects/consultation-notice/` (1 to 7 photos, 8 problems, 9 timeline).
- Figma file `NCGeSymRnPC5WfmNKOYIyM`: problems `363:580` (6 icons), timeline `363:345` (2 months, 6 cards). Research `369:314` is five EMPTY boxes.
- Hook-up: add `'1'` to `STORIES` in `src/pages/projects/projects-page.tsx`; copy the shape of `src/features/story/espacio-ideal/index.tsx`.
- Direction to propose (not approved): the story can be read the way the notice had to work. A live notice the reader looks at with low vision or low contrast, an aerial photo that turns into the simple street map, and contrast shown as measured numbers.

## Decisions already made (do not re-open)
- Every story is unique but shares `src/features/story/` (Opening, Chapter, Telling, `tie`). Owner: "I want every project to feel unique".
- Article feel. Words in the text react on hover; no image reveals, no big first letter, chapter title at the side, Deep Dives as the small button in their own section.
- Body text 16 px, full width, even margins and vertical spacing, no widows, article starts near the top.
- Panels dark. Interactive areas fit one screen. Photos side by side line up. No chapter rail on tablet or phone.
- Chapters must not repeat the overview. Impact is a dashboard, and its numbers are real: never invent or simulate one.
- Owner: "let's see previews on local host before pushing anything".

## Open questions for the owner
- The green notice has white text at 2.61 to 1 (measured in `weston-notice-4`; WCAG AA asks 4.5). The article says 100% AODA compliance. Tell it as a rejected option, or change the claim?
- Is there an older notice to show as the "before"? None is in the repo or the Figma file.
- What belongs in the empty research boxes?
- `main-site/dedupe-adobe-fonts` (one local commit, loads Adobe Fonts once): push it or drop it?
- Delete the old font tester `src/components/ui/font-playground.tsx`? Typography projects without a story still use it.

## Read these first (max 8)
- AGENTS.md
- last 3 entries of docs/LOG.md
- docs/mrs/030-story-details.md
- src/features/story/espacio-ideal/index.tsx, src/features/story/Telling.tsx, src/features/story/story.css
- docs/plans/experience-redesign.md on branch `main-site/redesign-plan` (newer than on `main`; bring it along)

## Risks and traps
- The photos show names, phone numbers and emails on the notices. Do not retype them into code, and do not rebuild the QR code.
- `src/index.css` has an unlayered `img { height: auto }` that beats Tailwind's `h-full`; stories override it in `story.css`.
- Inside a page use `cqh`, not `svh`: a page can be a small window.
- Safari on iOS 18 has no `text-wrap: pretty`; `tie.ts` prevents widows.
- `git add` new files before `scripts/check.sh`, or the privacy scan misses them.
- Not tested: a real phone or tablet, Safari on a Mac, Firefox.
- `docs/LOG.md` is about 860 lines; the rule is about 400. Archive at the next cleanup.

## Recommended model and effort for the next session
- opus, high: a new visual idea, hover and motion work, more than 10 files. Step down to sonnet, medium once the direction is approved and the brief is written.

## Starter prompt
```text
/start
```
