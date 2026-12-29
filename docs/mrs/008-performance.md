# MR 008: Faster pages with the same look

**Status:** in build · **Branch:** `main-site/performance` · **PR title:** Serve right-sized images, fix the project-page layout shift, cache static files
**Written by:** orchestrator · **Built by:** implementer agent

## Goal
Cut image weight and layout shift without changing how anything looks, so new content starts from a fast base.
Baseline, live site, Lighthouse 13.9 (2026-12-28): home mobile 90 (LCP 3.2 s), project 1 mobile 86 (LCP 3.8 s),
project 1 desktop 86 with layout shift 0.252 (poor), home desktop 100.

## In scope
1. **Image variants.** `scripts/image_variants.py` (Python standard library plus the `cwebp` command, no new npm packages): for every
   `public/projects/**/*.webp` wider than the target, write `<name>-800.webp` and `<name>-1600.webp` next to it
   (`cwebp -q 88 -m 6 -sharp_yuv`, transparency kept). Never upscale; drop a variant that is not at least 15% smaller than the original.
   Skip its own outputs, skip up-to-date files, remove nothing. Encode in parallel (a few workers).
   It also writes `src/data/imageManifest.json`: `{ "/projects/x/y.webp": { "w": 3125, "h": 2344, "variants": [800, 1600] } }`, sorted keys.
   Originals stay untouched and stay the largest `srcset` candidate.
2. **`src/components/ui/image.tsx`**: look `src` up in the manifest; when found, set `width`, `height`, `srcSet` and
   `sizes="(min-width: 1280px) 1184px, calc(100vw - 6rem)"` (the measured column). Unknown images behave as today.
   On error, the fallback must not keep the old `srcSet`.
3. **Hero image** in `projects-page.tsx`: `loading='eager'`, `fetchPriority='high'`. Every other image stays lazy.
4. **Logo**: `public/sago-logo-96.webp` (96 px tall, lossless; shown 32 px tall) used by the nav and by the preload in `index.html`.
   Keep `public/sago-logo.png` in the repo. Give the nav `<img>` its `width` and `height`; rendered size must stay the same.
5. **`index.html`**: remove the two unused Google Fonts preconnects.
6. **`vercel.json`**: `/assets/(.*)` gets `public, max-age=31536000, immutable`; `/projects/`, `/videos/`, `/fonts/` files and the logo get
   `public, max-age=86400, stale-while-revalidate=604800`. Page routes such as `/projects/1` must NOT get the file header (match on file extension).
   The catch-all rewrite must skip `/assets/`, so a missing old chunk is a 404 and never HTML cached for a year.
7. README: one short note on running the script after adding a project image.

## Out of scope
- `src/index.css` (another branch, `main-site/dedupe-adobe-fonts`, removes the second Adobe Fonts import).
- How Adobe Fonts loads (owner decision pending), content fixes, dead files, SEO, dependencies, `docs/`.
- Any visible change.

## Acceptance criteria (each one checkable)
- [ ] Project pages at 1350 and 412 px wide look the same as before (screenshot comparison by the orchestrator).
- [ ] Project page layout shift is under 0.1 on desktop.
- [ ] A 412 px wide phone loads the 800 or 1600 variant, not the original, for images that have one.
- [ ] Nav logo renders at the same size as before.
- [ ] Running the script twice changes nothing the second time.
- [ ] Every manifest path and variant exists on disk.

## Commands to run (paste final lines into the PR)
```bash
python3 scripts/image_variants.py
scripts/check.sh
```

## Edge cases
- Images narrower than 800 px; portrait images; images with transparency; a source already smaller than its re-encode.

## Privacy notes
- Nothing real in code, tests, commits, the PR or this file.

## Review notes (filled by /end)
- (empty)
