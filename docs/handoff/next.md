# Handoff to the next session

**Written:** 2026-12-18 · **By:** orchestrator (Claude Code) · **Project:** sagomade-website

## State
- Just finished: all branch content brought onto main. MRs 001 to 005 and 007 are merged (PRs 4 to 9); the cleanup is applied. Case (b): merged, next not chosen.
- Default branch: clean, `main` = `3896b18`; `scripts/check.sh` passes (lint, type-checking build, privacy scan). There are no automated tests.
- Open PRs: none. Only other branch: `claude/wizardly-allen-x2hfqa` (kept on purpose, see below). Tags `archive/blissful-ptolemy` and `archive/retro-redesign` hold the old redesign history.
- Live: sagomade.com (redirects to www) serves the redesigned home grid.

## Next MR
- Title: not chosen.
- Brief: not written; run /start.
- Candidates: (1) redo the `src/` reorganisation from scratch (MR 006); (2) use the retro intro scene (`src/features/retro`, unwired); (3) small MR for the `cross-spawn` audit findings (1 high, 1 critical, dev tooling); (4) add the two new kit lines to this project's `AGENTS.md`.

## Decisions already made (do not re-open)
- Owner: "let's bring all to main". Done as separate MRs re-applied onto fresh branches; no whole-branch merges.
- MR 006 (`src/` reorganisation) was NOT applied: it targets the old `home.tsx` that MR 002 replaced. It would be redone from scratch if wanted.
- Wizardly's dead-code, deps and asset commits were skipped: MR 001 already did that.
- Project images are downscaled to at most 3200 px wide (24 of 29); accepted by merging PR 4.
- README and `.claude/agents/implementer.md` were adapted to the real structure, then approved (PR 9). Prettier runs on `src`, `index.html`, `README.md` only.
- Owner: "All recommended" for the cleanup; "Apply all five" for the kit process fixes (pushed to sago-kit, `a218a64`).
- Obsolete Vercel Analytics branch and PR 1 closed: `main` already mounts the analytics component.

## Open questions for the owner
- Which candidate is the next MR?
- Root `optimize-images.sh`, `optimize-gifs.sh`, `test-optimization.sh` read `public/gifs` and write `public/optimized`, neither of which exists. Keep (earlier decision) or delete, and fix the `AGENTS.md` Commands line that names them?
- Where should the retro intro scene be used, if at all?
- Keep `claude/wizardly-allen-x2hfqa` (unapplied reorganisation and tsconfig/Prettier commits) or tag and delete it?

## Read these first (max 8)
- AGENTS.md
- docs/plans/branch-merge-roadmap.md (its status table still shows MR 007 as an open PR; it is merged)
- docs/mrs/002-home-grid-redesign.md
- last 3 entries of docs/LOG.md

## Risks and traps
- Not verified: the home-grid readout on a real phone; the scrubber and bug fixes were opened only on `/projects/1` and `/projects/9` (the other 12 share the template); the empty-heatmap and image-from-cache fixes were not exercised.
- GitHub ignores the `docs/LOG.md` union merge: if a PR conflicts only there, merge main into the branch locally.
- A stale `node_modules` fails `scripts/check.sh` on `three` imports: run `npm ci` first.
- Two old clones are in `~/.Trash` (`sagomade-website-home-20261218`, `sagomade-website-sago-made-20261218`); empty the Trash when sure. `~/Desktop/sagomade-retro-work` still holds `sago-ui` (a separate repo) and `tools/`: not this project, untouched.
- Vercel CLI 69.5.0 is installed but not logged in.

## Recommended model and effort for the next session
- sonnet, medium: planning one small MR. Step up to opus, high if the owner picks the `src/` reorganisation (touches well over 10 files, no tests).

## Starter prompt
```text
/start
```
