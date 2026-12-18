# MR 003: Retro intro scene (not wired into the app yet)

**Status:** built (PR open) · **Branch:** `main-site/retro-intro` · **PR title:** Add retro intro scene (unwired)
**Written by:** orchestrator · **Built by:** orchestrator (files copied, no new logic)

## Goal
Bring the owner's uncommitted retro-redesign work (a three.js desk intro scene, CRT styles and three concept descriptions) from the
`~/Desktop/sagomade-retro-work/site` worktree into git, so it is no longer only on one disk. It is NOT imported by any page, so the site does not change.

## In scope
- `src/features/retro/**` (7 files, ~1.9k lines), `public/intro/` (2 placeholder JPGs, 100K), `docs/retro-redesign/tools/make-placeholder.cjs`.
- Dependencies the scene needs: `three`, `@react-three/fiber`, `@fontsource-variable/geist`, `@fontsource-variable/geist-mono` (+ `@types/three`).

## Out of scope
- Wiring the scene into routes or `main.tsx`; any visual change; edits to the source worktree (left as it is).

## Acceptance criteria
- [x] `scripts/check.sh` passes (lint, type-checking build, privacy scan).
- [x] No file outside `src/features` imports it (`grep -rn "features/retro" src` is empty outside the folder), so the production bundle is unchanged (main chunk 361.89 kB, same as `main`).
- [x] `public/intro/` holds placeholders only (names say so).

## Privacy notes
- Nothing real in code, commits, the PR or this file.

## Review notes
- Owner decides later whether and where to use the scene. The new dependencies are only installed, not bundled, until it is imported.
