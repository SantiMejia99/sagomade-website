# MR 001: Debloat (unused code, dependencies, scripts, oversized images)

**Status:** built (PR open) · **Branch:** `main-site/debloat` · **PR title:** Debloat unused code, dependencies and oversized images
**Written by:** orchestrator · **Built by:** Cursor agent or `implementer` agent

## Goal
Remove what the site no longer uses and make routes load lazily, so later MRs (home redesign, intro, reorganisation) build
on a smaller tree. No visible change: every page must look and behave as it does on `main` today.

## Source of the change
The work already exists as four commits on the local branch `claude/retro-redesign` (worktree `~/Desktop/sagomade-retro-work/site`,
same repo, so the commits are available here). Apply them in order onto a fresh branch from `main` with `git cherry-pick`:

| Order | Commit | What |
|---|---|---|
| 1 | `ad11b5f` | Remove unused components, assets, 3 root media scripts, ~30 dependencies |
| 2 | `7df68dc` | Fix lint, correct dependency groups, `npm audit` fixes (adds `button-variants.ts`) |
| 3 | `a5669d1` | Lazy-load About and project routes (`src/App.tsx`, `src/components/Layout.tsx`) |
| 4 | `5ae6349` | Recompress 29 oversized project images (`public/projects/**`, binary) |

Expect conflicts in `package.json`, `package-lock.json`, `src/pages/contact.tsx` and possibly `README.md`
(`main` already fixed the `contact.tsx` lint error with a type alias: keep `main`'s version). Regenerate the lockfile with
`npm install` instead of hand-merging it.

## In scope
- The four commits above, and the conflict resolution they need.
- Anything the check or the dev server shows is now broken by them (a dangling import, a dependency still in use).
- Update `README.md` only where it names a removed script or dependency.

## Out of scope (do not touch)
- The home page and the playground grid: that is MR 002. Do NOT cherry-pick `20bb32c` (it moves the grid out of `home.tsx`)
  or anything after `4378c50`.
- The CRT/void redesign, videos, intro scene (`src/features/retro`), chapter scrubber, `src/` reorganisation, Prettier run.
- `scripts/`, `docs/` (except the PR's own log entry), `AGENTS.md`, `.githooks/`.
- Design changes of any kind. If something looks different, stop and say what.

## Acceptance criteria (each one checkable)
- [ ] `scripts/check.sh` ends with "all passed (no tests exist)": lint 0 errors, build ok, privacy clean.
- [ ] No dangling imports: `npm run build` passes and `grep -rn` for each removed component name (CustomCursor, DesignCounter,
      LoadingScreen, lazy-video, terminal, carousel, chart, table, sheet, select, ...) returns nothing under `src/`.
- [ ] Every removed dependency is truly unused: for each name removed from `package.json`, `grep -rn "<name>" src vite.config.ts` is empty.
- [ ] Every route renders in `npm run dev` with no console error: `/`, About, and one project page of each kind in `src/data`
      (list the URLs you opened in the PR). Home looks the same as on `main`.
- [ ] Routes are lazy: `npm run build` output shows separate chunks for About and the project pages.
- [ ] Numbers to report in the PR, before and after: size of `dist/` (`du -sh dist`), size of `public/`, number of dependencies in
      `package.json`, main JS chunk size. They should go down; none may go up.
- [ ] Images: the 29 recompressed files stay webp with the same aspect ratio. Oversized sources are downscaled to at most 3200 px wide (24 of 29); the owner confirms this in the PR.
- [ ] `npm audit` high/critical count is not worse than on `main` (report the counts).

## Commands to run (paste final lines into the PR)
```bash
git switch -c main-site/debloat origin/main
git cherry-pick ad11b5f 7df68dc a5669d1 5ae6349
npm install && scripts/check.sh
du -sh dist public; npm audit | tail -3
```

## Edge cases
- `ad11b5f` deletes `optimize-images.sh`, `optimize-gifs.sh` and `test-optimization.sh` at the repo root. `AGENTS.md` (Commands)
  names `./scripts/optimize-images.sh`, but the script actually lives at the root, so that line is already wrong. Do not decide
  alone: keep the root scripts (drop that part of `ad11b5f`) unless the owner says otherwise, and report in the PR that the
  `AGENTS.md` path needs fixing.
- `ad11b5f` removes `lazy-video.tsx`, `video.tsx` and `terminal.tsx`. MR 002 (home redesign) may need them back; that is fine,
  it will restore them from `claude/blissful-ptolemy-fmohm0`.
- A component that `main` uses but the branch deleted (the branch is older than `main`'s 2026-08 home-page commit): restore it
  and note it in the PR, do not guess.
- The projects-page edit in `~/sagomade-website` (uncommitted) is NOT part of this MR.

## Privacy notes
- Nothing real in code, commits, the PR or this file. Counts and key names only. `scripts/privacy_check.py --all` must be clean.

## Review notes (filled by /end)
- (empty)
