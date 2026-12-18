# Plan: bring all unmerged branch content onto main

Owner decision (2026-12-17): all new content from the other branches should end up on `main`, as separate small MRs, one at a time.
Each row becomes one `docs/mrs/NNN-*.md` brief before it is built. Nothing is merged by merging a whole branch; commits are
cherry-picked or re-applied onto fresh branches off `main` and the source branches stay untouched until the end.

State as of 2026-12-17 (`main` = `da61677`). `claude/blissful-ptolemy-fmohm0` contains all of `claude/retro-redesign`.
`claude/wizardly-allen-x2hfqa` is a separate line that overlaps the debloat and touches the same files.

| MR | Topic | Source | Needs from the owner |
|---|---|---|---|
| 001 | Debloat, lazy routes, image recompression | `claude/retro-redesign`: `ad11b5f 7df68dc a5669d1 5ae6349` | brief written; go to build |
| 002 | Home grid redesign: void, CRT curve, videos, terminal readout, drag | `20bb32c`, `4378c50` and the later commits up to `f14534d` on `claude/blissful-ptolemy-fmohm0` | design approval after a preview; decide what to do with the "WIP" commit `3d2684a` (playground grid and projects page) |
| 003 | Retro intro scene (`src/features/retro`, `public/intro`, deps) | UNCOMMITTED in `~/Desktop/sagomade-retro-work/site` | commit it to a branch first (the owner says when); confirm it is meant to ship |
| 004 | Chapter scrubber and grid-animations tool | `7b52865` on `claude/wizardly-allen-x2hfqa`; an untracked `chapter-scrubber.tsx` in the blissful worktree (compare the two) | pick which version; confirm where the tool belongs |
| 005 | Bug fixes (effect cleanup, race conditions), leftover dead code | `8e5dca0`, `92ba960`, `ba27c30`, `05f8025` on wizardly | after 001 most removals are already done: re-apply only what is left |
| 006 | `src/` reorganisation | `b796024` on wizardly | last of the code MRs: it moves files that 002-005 edit |
| 007 | README rewrite, `implementer` agent, Prettier run | `b0755fb`, `113c720`, `db9788a`; re-run `npm run format` instead of cherry-picking the format commit | approve adding `.claude/agents/implementer.md` (AGENTS.md lists it as "when present") |
| - | Projects-page edit | UNCOMMITTED in `~/sagomade-website` (`projects-page.tsx`, +3/-24) | owner commits or stashes it; it may belong to 002 |
| - | Vercel Web Analytics branch | `origin/vercel/install-and-configure-vercel-w-vpf3iw` | `main` already uses `<Analytics/>` from `@vercel/analytics/react`; the branch adds a second `inject()` call. Recommend closing it, not merging |

Rules for every MR: branch `main-site/<topic>` from the fresh `main`; `scripts/check.sh` green; diff read in full; squash-merge only when the owner says.
After the last MR: archive the source branches and retire the old clones and worktrees (use `/cleanup`, with the owner's confirmation).

## Status (2026-12-17, end of session)
| MR | Result |
|---|---|
| 001 debloat | merged (PR 4) |
| 002 home redesign | merged (PR 6); the projects-page half of the WIP commit went to 004 |
| 003 retro intro | merged (PR 5), unwired |
| 004 chapter scrubber, spacing, grid-animations assets | merged (PR 7) |
| 005 bug fixes | merged (PR 8): `8e5dca0` + debug logs removed; wizardly's dead-code, deps and asset commits skipped because MR 001 already did them |
| 006 `src/` reorganisation | NOT applied: `b796024` splits the old `home.tsx` and moves files that the redesign (002) replaced, so it cannot be cherry-picked. A reorganisation would have to be redone from scratch against current `main`. Owner decides if wanted |
| 007 README, agent, baseUrl, Prettier | PR open for owner review (adapted, see its brief) |
| Vercel Analytics branch | not merged: `main` already has `<Analytics/>`; PR 1 can be closed |
