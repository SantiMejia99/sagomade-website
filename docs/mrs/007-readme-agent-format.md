# MR 007: README, implementer agent, baseUrl, Prettier

**Status:** built (PR open, owner review requested) · **Branch:** `main-site/readme-agent-format` · **PR title:** README, implementer agent, drop baseUrl, format source
**Written by:** orchestrator · **Built by:** orchestrator

## Goal
Bring the last pieces of `claude/wizardly-allen-x2hfqa` onto `main`: the README rewrite (`b0755fb`), the implementer agent (`113c720`), the `baseUrl` removal (`2bf7453`) and the Prettier run (`db9788a`).

## What was adapted, and why
Those commits describe the layout produced by `b796024` (the `src/` reorganisation, MR 006), which is NOT on `main` and cannot be re-applied (see the roadmap). Copying them verbatim would document files that do not exist, so:
- `README.md`: wizardly's text, with the structure, scripts and content-editing sections rewritten for what `main` has today (playground grid, scrubber, retro scene, tools, docs, `scripts/check.sh`). The video link and intro paragraph are kept. The original CS50-style "Description" text is replaced: the owner should confirm.
- `.claude/agents/implementer.md`: wizardly's text with only stale facts corrected (folder structure, transition helper path, the `npm run check` and `scripts/optimize-images.sh` mentions, file paths in the audit list, the retro-direction paragraph), plus a Git section that follows `AGENTS.md`. The rules about never making design decisions are untouched.
- `tsconfig.json`, `tsconfig.app.json`: `baseUrl` removed (every path already starts with `./`; build passes).
- Prettier: run on `src/`, `index.html`, `README.md` only (6 files). `.prettierignore` now also skips `docs/`, `AGENTS.md`, `CLAUDE.md`, `tools/`, `vercel.json`, `.claude/` (append-only log, generated scenes).
- Not taken from `b0755fb`: new `typecheck` and `check` npm scripts, ESLint tweaks (`scripts/check.sh` is the gate).

## Acceptance criteria
- [x] `scripts/check.sh` passes; `npx prettier --check .` passes.
- [x] README paths exist (`src/app/dashboard/data.json`, `components/playground`, `tools/grid-animations`, ...).
- [ ] Owner reads the README and the agent file and confirms.

## Privacy notes
- Nothing real in code, commits, the PR or this file. The public contact page is not touched.
