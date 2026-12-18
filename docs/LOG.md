# Log

Append-only. Newest last. Template (copy for each entry):

```
## YYYY-MM-DD · <who/what> · <short title>
**Asked:** ...
**Did:** ... (commands with trimmed key output)
**Decisions:** ... and why
**Open:** ...
```

## 2026-12-17 · orchestrator (Claude Code) · Adopt the sago-kit workflow
**Asked:** Move the portfolio onto the sago-kit workflow (same as finance-app and match-point) as one small MR.
**Did:** Checked skills (handoff, start-mr, finish-mr, new-project, cleanup present as symlinks into sago-kit). Compared 3 clones plus this one:
only `~/Developer/sagomade-website` is current; `~/Desktop/sagomade-website` does not exist; `~/sagomade-website` has 1 uncommitted
file (projects-page.tsx); `~/Desktop/Sago Made/sagomade-website` is stale (2025-08). Built on the earlier local commit b9dcfc5
(AGENTS.md, CLAUDE.md, docs/, .gitattributes union merge, privacy_check.py, install_hooks.sh, .githooks/pre-commit, check.sh).
Removed a stray committed `HEAD` worktree entry (gitlink) and its directory. Dropped "write the tests" from `.cursor/rules/project.mdc` (no tests here).
`npm ci` (node_modules was incomplete, build failed on missing modules). Fixed 1 pre-existing lint error in `src/pages/contact.tsx`
(empty interface -> type alias) so check.sh can pass. `scripts/install_hooks.sh` run.
`scripts/check.sh` -> lint 0 errors (6 warnings, pre-existing), build ok, privacy clean (245 files), "all passed (no tests exist)".
**Decisions:** One lane (`main-site`), no cms/web split. There are NO automated tests; the gate is lint + type-checking build + privacy scan.
The one allowed contact address is the one already on the public contact page, listed in `scripts/privacy_allow.txt`.
Root image/GIF scripts left untouched.
**Open:** PR awaits owner's merge go. Retire the old clones after committing or stashing the edit in `~/sagomade-website`.
Two other worktrees and a scratch worktree exist (see `git worktree list`). 6 lint warnings remain. Run /handoff, then a fresh session for the first real MR.

## 2026-12-17 · orchestrator (Claude Code) · Merge PR 2, survey branches, brief 001, roadmap
**Asked:** Merge the adoption PR, review the other branches, preview the home-page redesign, write the debloat brief, bring all new branch
content onto main, install the Vercel CLI.
**Did:** Squash-merged PR 2 (`da61677`). Surveyed 4 remote and 4 local branches plus 2 extra worktrees (`git for-each-ref`, `git diff --stat`).
Previewed `main` (port 5176) against `claude/blissful-ptolemy-fmohm0` (port 5180) in the browser pane. `npm i -g vercel` -> 69.5.0
(`/opt/homebrew/bin/vercel`; not logged in, no project linked). Wrote `docs/mrs/001-debloat.md` and `docs/plans/branch-merge-roadmap.md` (7 MRs).
Fixed the `AGENTS.md` media-helper path (script lives at the repo root, not `scripts/`).
**Decisions:** Separate MRs, re-applied from the branches onto fresh branches off `main`; no whole-branch merges. Debloat first
(it comes from `claude/retro-redesign`, the base of the redesign). Vercel Analytics branch is obsolete (`main` already has `<Analytics/>`): propose closing.
Brief 001 keeps the root media scripts unless the owner says otherwise.
**Open:** Owner go to build 001. Home redesign needs design approval. Uncommitted work to preserve: retro intro in `~/Desktop/sagomade-retro-work/site`
(package files, `docs/`, `public/intro/`, `src/features/`), projects-page edit in `~/sagomade-website`, untracked `chapter-scrubber.tsx` in the blissful worktree.
Two dev servers I started are still running (ports 5176 and 5180).

## 2026-12-17 · orchestrator (Claude Code) · MR 001 debloat built from brief
**Asked:** Build `docs/mrs/001-debloat.md`.
**Did:** Branch `main-site/debloat` from `main` (`4bcf063`). `git cherry-pick ad11b5f 7df68dc a5669d1 5ae6349`: no conflicts. Restored the 3 root
`optimize-*.sh`/`test-optimization.sh` scripts that `ad11b5f` deleted (brief: keep them unless the owner says otherwise). `npm install` refreshed the lockfile.
`scripts/check.sh` -> lint 0 errors, build ok, privacy clean (204 files), all passed (no tests).
Grep checks: no removed component or dependency is still imported; no code references the 21 deleted `public/videos/*` files or the favicon `.ico`.
Browser (dev server): `/`, `/about`, `/contact`, `/projects/1`, `/projects/9` render, 0 console errors.
Before -> after: `dist/` 64M -> 41M; `public/` 55M -> 35M; dependencies 41 -> 14 (dev 22 -> 17); main JS chunk 603 kB -> 362 kB
(now 5 JS chunks, About and Projects split out); `npm audit` 21 (14 high, 3 critical) -> 10 (1 high, 1 critical).
**Decisions:** Kept root media scripts. `src/App.css` was trimmed (not deleted) by the commit, still imported by `App.tsx`: fine.
**Open:** Remaining audit findings (1 high, 1 critical, in `cross-spawn`, a dev-tool dependency) left for a separate MR; `npm audit fix` would change the lockfile beyond this brief.
Owner to review the diff and say merge. Next: MR 002 (home redesign) needs design approval; see `docs/plans/branch-merge-roadmap.md`.

## 2026-12-17 · orchestrator (Claude Code) · Correction to the MR 001 entry
Checked image dimensions after the PR was opened (`sips`, 29 modified webp files vs `main`): 24 are downscaled to at most 3200 px wide
(sources 4500 to 12478 px), 5 only shrank in bytes. The brief's "keep pixel dimensions" criterion was wrong for this commit; PR 4 says so and asks the owner to confirm.

## 2026-12-17 · orchestrator (Claude Code) · MR 004 chapter scrubber
**Asked:** Continue bringing all branch content to main while MR 002 finishes.
**Did:** Worktree `~/Developer/sagomade-wt/004`, branch `main-site/chapter-scrubber` from `main`. Added `chapter-scrubber.tsx` (wizardly `7b52865`), applied the projects-page diff of `3d2684a`
(`git apply --3way`, clean) and the owner's uncommitted spacing edit from `~/sagomade-website` (clean), added `tools/grid-animations/assets` (10 files, 4.0M). `scripts/check.sh` passed.
Browser, `/projects/1`: rail visible, hover card shows a section title, 0 console errors.
**Decisions:** Assets go with this MR because MR 002's tool has scripts but no sources. The old projects-page edit in `~/sagomade-website` is now preserved here; that clone can be retired.
**Open:** Merge after MR 002 and 003. Not checked: the other 13 project pages (same template, different data).
