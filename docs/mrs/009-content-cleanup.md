# MR 009: content fixes and dead files

**Status:** PR 11 open, merge waits for the owner · **Branch:** built on `claude/adoring-merkle-e7ca2e`, pushed as `main-site/content-cleanup`; PR 10 (performance) is merged to `main`, so the PR targets `main` · **PR title:** Fix the Impact pop-ups and the 404 page, remove dead files
**Written by:** orchestrator · **Built by:** orchestrator, in one session, as the owner asked

## Goal
Fix the content mistakes and remove the dead files the 2026-12-28 audit found. Nothing that renders correctly today may look different.

## In scope
1. `src/pages/projects/projects-page.tsx`: the Impact section renders `accordionImpactData`, not `accordionResearchData`.
2. `src/pages/NotFound.tsx`: remove the broken image (its source is the string `image404`).
3. `src/components/ui/image.tsx`: drop the `/placeholder.svg` fallback (the file does not exist). A failed image stays
   invisible, so no broken icon shows; no new visual design.
4. `src/data/projectData.json`: "Campaig" to "Campaign" in project 7's category.
5. Delete `optimize-images.sh`, `optimize-gifs.sh`, `test-optimization.sh` and their mentions in `AGENTS.md`, `README.md`
   and `.claude/agents/implementer.md`. In that agent file, also drop the three "open design calls" this MR fixes.
6. Delete four unused images: `biglieri-25-years-ph.webp`, `espacio-website-placeholder.webp`,
   `espacio-catalogues-placeholder-1.webp`, `biglieri-bph.webp`.
7. Delete the images listed in `images` but never shown (one each in projects 2, 3 and 7, two in 8) and renumber the
   image index fields of those projects.
8. `src/index.css`: remove commented-out code, the repeated `video` rule and unused rules.
9. Remove unused data fields: `status`, `target`, `limit` in `src/app/dashboard/data.json`; the top-level `content`
   of each project in `projectData.json` (accordion items keep their own `content`).
10. Rerun `python3 scripts/image_variants.py`; delete the copies of removed originals.
11. `npm audit fix` without `--force`.

## Out of scope
- Project 7's Problem and Process images (the wine project's; the owner will supply the right ones).
- The Research pop-up text that projects 13 and 14 share (owner's copy).
- `/contact` (ask the owner whether to link or delete it).
- The retro intro and its dependencies.
- The Adobe Fonts `@import` line in `src/index.css` (`main-site/dedupe-adobe-fonts` removes it).
- Commented-out code outside `src/index.css`, and unused CSS variables.

## Acceptance criteria (each one checkable)
No automated tests exist, so each item is checked by search, build output or a browser.
- [x] Impact pop-ups on projects 1, 2, 3, 7, 8 show the text from `accordionImpactData`.
- [x] The 404 page has no `<img>` from the page body, and the heading, text and home link still render.
- [x] An image whose file is missing renders with `opacity: 0`.
- [x] Projects 1, 2, 3, 7, 8 show the same images in the same order and at the same size as before this MR.
- [x] A search finds no reference to any deleted file, apart from `docs/` history and the grid-animation prep script,
      which reads the four originals from commit `4378c50`, not from the working tree.
- [x] Every image index in `projectData.json` is in range, and every listed image is shown.
- [x] The built CSS differs from the previous build only by the removed rules.
- [x] `scripts/check.sh` passes; `npm audit` result recorded: 1 high (`tar`) left.

## Commands to run (paste final lines into the PR)
```bash
scripts/check.sh
```

## Edge cases
- Image fields are indexes into `images`: removing an entry shifts every later index.
- Global rules in `src/index.css` are unlayered and beat Tailwind utilities, so only rules that match nothing or repeat
  another may go.

## Privacy notes
- Nothing real in code, commits, the PR or this file.

## Review notes (filled by /end)
- Checked in a browser at 1280x800, this build against the `main-site/performance` build (projects 1, 2, 3, 7, 8):
  same image files, rendered sizes and page heights. Not checked at phone width.
- `tar` stays: it comes from `@tailwindcss/oxide` 4.1.10, and clearing it means upgrading Tailwind, outside this MR.
- Tailwind also scans `docs/`, so class names written here or in the log end up in the built CSS. The unused 1/1 aspect
  rule is back for that reason; it matches no element.
