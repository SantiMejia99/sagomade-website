# Handoff (overwritten each session)

**State:** `main` = `9111c64` (MR 001 debloat merged, PR 4). MR 002 (home grid redesign) is on `main-site/home-grid`, PR open, check green, NOT merged (owner says).
**Plan:** `docs/plans/branch-merge-roadmap.md` (7 MRs). 001 done, 002 awaiting merge. Next is 003 (retro intro) or 004 (chapter scrubber).
**Check:** `scripts/check.sh` (lint + build + privacy; no tests). 002 sizes: dist 41M -> 40M, public 35M -> 35M.
**Open, needs the owner:**
- Merge the MR 002 PR.
- 004 must also take the projects-page half of WIP `3d2684a` (it imports `chapter-scrubber`); the other half (type fix) is in 002. Compare the untracked `chapter-scrubber.tsx` in `~/Desktop/sagomade-blissful-work` with `7b52865` on wizardly. `tools/grid-animations/` already came in with 002.
- 003: retro intro is UNCOMMITTED in `~/Desktop/sagomade-retro-work/site`; owner must commit it to a branch first.
- Uncommitted projects-page edit in `~/sagomade-website`; close `origin/vercel/install-and-configure-vercel-w-vpf3iw`; approve `.claude/agents/implementer.md` (MR 007).
- Remaining audit findings (cross-spawn, 1 high, 1 critical): separate small MR if wanted.
**Next session:** run /handoff, then /start in a fresh session; Opus/high for 004 (design choice between two versions), Sonnet/medium fine for 003 once committed.
