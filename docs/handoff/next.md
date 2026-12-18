# Handoff (overwritten each session)

**State:** MR "adopt sago-kit" is on branch `main-site/adopt-sago-kit`, PR open against main, check green, NOT merged (waiting for the owner).
**Canonical clone:** `~/Developer/sagomade-website`. `~/Sago Made` clone is stale; `~/sagomade-website` has 1 uncommitted file (projects-page.tsx); not touched.
**Check:** `scripts/check.sh` = lint + build (tsc) + privacy scan. No tests exist. Lint has 6 warnings, 0 errors.
**Open:**
- Owner to say merge on the adopt-sago-kit PR.
- Retire old clones and extra worktrees (`git worktree list`) when ready.
- First real MR not chosen yet; ask the owner.
**Next session:** run /start, fresh session. Suggested: Sonnet, medium effort for a small MR.
