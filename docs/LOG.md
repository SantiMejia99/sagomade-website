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
## 2026-12-17 · orchestrator (Claude Code) · MR 003 retro intro (unwired)
**Asked:** "Bring all to main": includes the owner's uncommitted retro-redesign files in `~/Desktop/sagomade-retro-work/site`.
**Did:** Worktree `~/Developer/sagomade-wt/003`, branch `main-site/retro-intro` from `main`. Copied `src/features/retro` (7 files), `public/intro` (2 files, 100K),
`docs/retro-redesign/tools` (1 file); added 5 dependencies via `npm pkg set` + `npm install`. `scripts/check.sh` passed. Source worktree untouched.
**Decisions:** Merge unwired: the scene is not imported anywhere, so the bundle is unchanged. Handoff left for the last MR to avoid conflicting rewrites.
**Open:** Owner to decide where the scene is used. Merge after MR 002 lands.
## 2026-12-17 · orchestrator (Claude Code) · MR 002 home grid redesign
**Asked:** Bring the home-grid redesign from `claude/blissful-ptolemy-fmohm0` onto main as one MR; brief first; owner approves design before building.
**Did:** Wrote `docs/mrs/002-home-grid-redesign.md`. Dry run in a scratch worktree: `git cherry-pick` of `20bb32c` and `4378c50`..`f14534d` (skipping `5ae6349`, already on main) applied with no conflicts, check green.
Owner approved the design and asked to include WIP `3d2684a`. Branch `main-site/home-grid` from `origin/main`: 24 commits cherry-picked, no conflicts. `3d2684a` has two parts: a 3-line type fix in
`infinite-playground-grid.tsx` (kept) and a `projects-page.tsx` rewrite that imports `@/components/ui/chapter-scrubber` (does not exist on main, build fails with TS2307). Reverted only the projects-page part (`git checkout origin/main -- ...`); it goes with MR 004.
`scripts/check.sh` -> lint 0 errors, build ok, privacy clean (257 files), all passed (no tests).
Sizes: `public/` 35M -> 35M (adds `public/videos/grid` 7.5M, removes 10 unused `public/optimized/*.webp`); `dist/` 41M -> 40M. One new dependency key: `@fontsource-variable/geist-mono`.
Browser (dev server): desktop 1024 wide: 56 grid videos all playing, muted, looping; hover readout appears after a pause; drag keeps the item under the pointer; 0 console errors. Phone 375: no horizontal overflow, readout present in the page, videos playing, 0 console errors. `/about`, `/contact`, `/projects/1` render, 0 errors.
**Decisions:** Dropped the projects-page half of the WIP commit: it cannot build without chapter-scrubber (MR 004). `tools/grid-animations/` arrives here because the redesign commits add it; roadmap row 004 lists a grid-animations tool from another branch, compare then.
**Open:** Owner says merge (squash). Then MR 003 or 004. Phone readout position was not captured in a screenshot (only confirmed present in the DOM); owner may glance at it on a phone.

## 2026-12-17 · orchestrator (Claude Code) · MR 005 bug fixes
**Asked:** Continue bringing all branch content to main (wizardly cleanup commits).
**Did:** After PRs 5, 6, 7 merged (main `175b3b1`; PR 6 merged by me on the owner's "bring all to main" because the 002 session declined to take that message second-hand; PRs 5 and 7 needed `main` merged into them: `package.json`/lockfile and `docs/LOG.md`).
Worktree `~/Developer/sagomade-wt/005`, branch `main-site/bugfixes-dead-code`. `git cherry-pick -x 8e5dca0` (clean), removed 6 debug `console.log`. Unused-file and unused-dependency script over `src` and `package.json`: nothing unused except the intentionally unwired retro scene.
`scripts/check.sh` passed; browser pass on `/about`, `/projects/9`, home -> About click; 0 console errors.
**Decisions:** Skip wizardly's dead-code, deps and asset commits (already done by MR 001; `05f8025` also removes root media scripts the owner keeps).
**Open:** Merge after review. MR 006 (`src/` reorganisation) next.

## 2026-12-17 · orchestrator (Claude Code) · MR 006 not applicable, MR 007 built
**Asked:** Bring all branch content to main.
**Did:** MR 005 merged (PR 8, `54121fe`). Checked `b796024` (`src/` reorganisation): it extracts components from the old 600-line `home.tsx`, which MR 002 replaced, so it cannot be cherry-picked; recorded in the roadmap, not applied.
MR 007: worktree `~/Developer/sagomade-wt/007`, branch `main-site/readme-agent-format`. README rewritten for the real structure, implementer agent copied with stale facts corrected, `baseUrl` removed from both tsconfigs, Prettier run on src/index.html/README only (6 files), `.prettierignore` extended.
`scripts/check.sh` passed, `npx prettier --check .` passed.
**Decisions:** Adapt, do not copy verbatim, documents that describe a structure `main` lacks. Docs, `tools/`, `.claude/` are not formatted by Prettier (append-only log).
**Open:** Owner reviews README and agent file, then says merge for the 007 PR. Optional: redo the `src/` reorganisation from scratch (006).

## 2026-12-18 · orchestrator (Claude Code) · Cleanup and handoff
**Asked:** Run /cleanup, apply "All recommended", apply the process fixes, then run the handoff.
**Did:** Cleanup (owner approved the list): 10 branches deleted (8 merged `main-site/*`, `claude/blissful-ptolemy-fmohm0`, the Vercel Analytics branch; tags `archive/blissful-ptolemy` and `archive/retro-redesign` pushed first; local `claude/retro-redesign` deleted), 7 worktrees removed, PR 1 closed with a comment, 2 old clones moved to `~/.Trash`, 3 sessions archived. Baseline and final `scripts/check.sh` passed (after `npm ci`).
Process audit: 5 fixes applied in sago-kit (`a218a64`): union-merge note, merge-authority rule, evidence-based criteria, cleanup baseline, Trash handling.
**Decisions:** Root media scripts were not in the approved set, so they were left alone. No cleanup PR: no repo file changed.
**Open:** See `docs/handoff/next.md`.

## 2026-12-28 · Builder (Claude Code) · Galaxy home prototype (local only)
**Asked:** Build section 5 of `docs/plans/experience-redesign.md` (on branch `main-site/performance`, not on main yet) as a local prototype at `/lab/galaxy`; leave the home untouched; measure both; no push, no PR.
**Did:** New `src/features/galaxy/` plus the lazy route in `src/App.tsx`. One WebGL canvas (`three`), 14 clips each decoded once, fish-eye computed in the vertex shader (`lens.ts`), three levels, drag with momentum, readout on the project, plain link list for keyboard, screen readers, reduced motion and no WebGL. Tunables in `config.ts`, draft categories in `categories.ts`.
Frame times, production build, visible Chrome 159 window, 1440x898 at 2x, M4 Pro at 120 Hz, same 4 s scripted drag, 3 runs each:
home median 33.3 ms, slowest 5% average 39.7 ms (30 fps); prototype category level 8.3 / 9.3 ms, overview 8.3 / 9.3 ms (120 fps). Main-thread work per frame 5.95 ms against 0.76 ms.
With the processor slowed 4x (2 runs): home 33.3 / 53.2 ms, prototype 8.3 / 9.3 ms.
Cause on the home: 63 to 70 videos playing at once. With them paused the same drag runs at 8.3 / 9.3 ms.
Download: 146 kB gzip more (572 kB raw), only on this route; the home requests none of it.
`scripts/check.sh` -> all passed. Browser: 18 scripted checks at 1440 and 390 wide passed, console clean.
**Decisions:** Plain `three` instead of `@react-three/fiber`: nothing here re-renders through React, so fiber would only add download. Lens in the vertex shader, not a screen filter: no blur, and pointer hits stay exact.
**Open:** Owner has not judged the look, the categories or the scroll direction. Not tried on a real phone, in Safari or in Firefox. Clips are 480x376, so they look soft at project level.

## 2026-12-28 · orchestrator (Claude Code) · Site audit, MR 008 performance, redesign proposal
**Asked:** Audit the site for stale or duplicate content and speed (Lighthouse), recommend a plan. Owner approved the plan and asked for a larger redesign (windows and dock, sidebar, story pages, graphics as components, galaxy home).
**Did:** Baseline on the live site: home mobile 90, project 1 mobile 86, project 1 desktop 86 (layout shift 0.252), About mobile 87, home desktop 100, SEO 83 everywhere.
Brief 008 built by the implementer agent in worktree `~/Developer/sagomade-wt/008`: 243 smaller image copies (20 MB) plus manifest and script, `srcset` and sizes on project images, eager hero, 1.6 KB logo (was 69 KB), cache headers, `/assets/` left out of the SPA rewrite.
Old and new build on one local server: project mobile 83 to 90, project desktop 84 to 99 (layout shift 0), home mobile 89 to 94. Screenshots match. `scripts/check.sh` passed.
Wrote `docs/plans/experience-redesign.md` (proposal, not approved).
**Decisions:** Image copies are committed instead of made at build time, so the build needs no extra tool. The duplicate Adobe Fonts import is fixed on another branch (`main-site/dedupe-adobe-fonts`), not here. How Adobe Fonts loads is unchanged: owner decision (render-blocking, up to about 1.5 s on mobile).
**Open:** Audit findings for MR 009: the Impact pop-ups show the Research text (`projects-page.tsx`); project 7 shows the wine project's Problem and Process images (owner to supply); projects 13 and 14 share one Research pop-up text; the 404 page image is broken; `/placeholder.svg` is missing; nothing links to `/contact`; "Campaig" typo in project 7's category; dead scripts, images, CSS and data fields; 10 dev-only `npm audit` findings.
SEO MR: per-page titles and descriptions, link previews, `robots.txt`, sitemap, real 404 status.

## 2026-12-28 · orchestrator (Claude Code) · MR 008 merged, About and loading added to the plan
**Asked:** Merge PR 10; plan better About widgets (in the spirit of Paul Rand) and a consistent loading experience. Show previews on localhost before pushing.
**Did:** Squash-merged PR 10 (`6000ee3`) and checked the live site: scripts, pages, cache headers and the `/assets/` 404 are right. Live Lighthouse, same samples as the baseline:
home mobile median 90 to 92, project 1 mobile 86 to 90, project 1 desktop 86 to 99 (layout shift 0.252 to 0). Added sections 6 and 7 to `docs/plans/experience-redesign.md`.
Three sessions started by the owner: MR 009 content cleanup, windows prototype, galaxy home prototype.
**Decisions:** Owner rule: preview on localhost before any push.
**Open:** A missing image or video still returns the home page with a one-day cache header (fix with the real 404 in the SEO MR). The About calendar opens on empty months. The design log names clients in public text: owner to confirm that is fine.
## 2026-12-28 · Builder (Claude Code) · Galaxy prototype brought up to main (local only)
**Asked:** Merge main after PR 10, re-check the prototype against the plan, measure again.
**Did:** `git merge origin/main` (`6000ee3`), no conflicts. The merged plan is identical to the copy the prototype was built from. `scripts/check.sh` -> all passed; the 18 browser checks passed again.
Frame times repeated on the merged build (same method, 3 runs each, machine load average about 7): home 33.3 ms median, slowest 5% average 34.4 ms; prototype category 8.3 / 9.3 ms, overview 8.3 / 9.3 ms. Medians match the first measurement; the home's slowest 5% was 39.7 ms then.
**Decisions:** None.
**Open:** Same as the prototype entry above.

## 2026-12-29 · Builder (Claude Code) · Galaxy prototype becomes an infinite grid of neurons (local only)
**Asked (owner, after trying the prototype):** scroll around with the touchpad; feel like a brain and neurons, not outer space; keep the grid, professional and easy to read; make it infinite; stop cutting the animations to a circle.
**Did:** Rebuilt `src/features/galaxy/` at `/lab/galaxy`; the current home is untouched. The 14 projects and one cell per draft category form a 5x4 block that repeats forever, each repeat shifted sideways; each project is placed near its category, computed from `categories.ts`.
Two-finger scroll and mouse wheel pan both ways, pinch or Ctrl/Cmd + scroll zooms around the pointer, drag keeps its momentum, arrow keys step. Starts at reading distance.
Each category is a neuron (`neurons.ts`) with a branch to each of its projects, routed through the gaps; pointing at a project or category fires it and dims the rest. Stars and dust removed. Category menu along the bottom.
Clips show their whole 480x376 frame with the background removed in the shader. Measured: the old circle cut artwork in 9 of 14 clips.
Same scripted 4 s drag, visible window 1440x898 at 2x, 120 Hz, median / slowest 5% average: home 33.3 / 34.3 ms, prototype reading 8.3 / 9.3, zoomed out 8.3 / 9.3 (3 runs each). CPU slowed 4x (2 runs): home 33.3 / 61.4, prototype 8.3 / 9.5 and 8.3 / 9.3.
Download: 148 kB gzip more, only on this route. `scripts/check.sh` -> all passed. Browser: 19 desktop and 8 phone and fallback checks passed, console clean.
**Decisions:** Scroll pans and never zooms, so touchpad and mouse wheel behave the same. The view only lines itself up with a project when zoomed in on one; elsewhere it stays where it is left.
**Open:** Owner has not judged this version. The Poss magazine clip runs out of its own video frame at moments: it now fades there, but only a new export fixes it. Not tried with a physical touchpad or phone, or in Safari or Firefox. Categories are still a draft. Clips look soft at project level.

## 2026-12-29 · Builder (Claude Code) · Galaxy prototype: neurons out, zoom back, projects float (local only)
**Asked (owner):** remove the neuron visual but keep the UI; bring back the galaxy's zoom in and out; reach categories by zooming, not through a menu, or make the menu less intrusive; no container around a zoomed-in project, it should float in an endless void.
**Did:** Removed the neurons (`neurons.ts`) and the category menu. Zoom has three stops again: everything, one category, one project. One gesture moves one stop, toward whatever is under the pointer. Trackpad pinch and mouse wheel zoom; two-finger scroll and drag still move around the endless grid.
Each category's name is now large type in a cell of its own; inside a category the others dim and stand back. The bottom left corner only says where you are ("All / Packaging") and each step is a way back out.
A zoomed-in project has no frame: it bobs and turns slightly toward the pointer, its text sits under it, and the other projects drift back into the dark, smaller with distance. Removed the grey oval baked into the Paradigm Shift clip in the shader (`clips.key` in `config.ts`).
Same scripted 4 s drag, visible window 1440x898 at 2x, 120 Hz, 3 runs, median / slowest 5% average: home 33.3 / 34.3 ms; prototype 8.3 / 9.3 ms at all three stops. Not repeated with a slowed CPU.
Download: 144 kB gzip more, only on this route. `scripts/check.sh` -> all passed. Browser: 32 desktop, phone and fallback checks passed, console clean.
**Decisions:** Mouse wheels zoom and trackpads scroll, told apart by how each reports its steps; when unsure it scrolls. It opens zoomed out, since zooming is now how categories are found.
**Open:** Owner has not judged this version. Wheel and trackpad were simulated: not tried with real ones, on a real phone, or in Safari or Firefox. Categories are still a draft. Poss magazine still needs a new export; clips look soft at project level.

## 2026-12-29 · Builder (Claude Code) · Galaxy prototype: projects only, closer, hover back (local only)
**Asked (owner):** the grid is too zoomed out; get rid of the categories and keep only the projects; the hover on projects is gone.
**Did:** Removed categories everywhere (grid, corner, list, `categories.ts`, `names.ts`). Every cell of the endless grid is now a project, in the site's order, with copies kept as far apart as possible (`layout.ts`).
It opens with projects about 260 px tall at 1440x900 (120 px before), 8 whole ones in view. Zoom has two stops: the grid and one floating project.
Hover works across the grid: the project grows, turns toward the pointer and types its text, the others dim. Close up, the drifting projects respond too.
Download: about 142 kB gzip more, only on this route. `scripts/check.sh` -> all passed. Browser: 32 desktop, phone and fallback checks passed, console clean.
**Decisions:** No view further out than the opening one, since the owner found that too far.
**Open:** Frame times not measured again on this version (the last one ran at 8.3 ms median). Owner has not judged it. Not tried with a real trackpad, mouse or phone, or in Safari or Firefox. Poss magazine needs a new export.

## 2026-12-29 · Builder (Claude Code) · Galaxy prototype: speed measured, clips fixed in Safari's engine (local only)
**Asked (owner):** keep going; the open points were speed on the new version and trying it outside Chrome.
**Did:** Speed, visible Chrome window 1440x862@2x, 120 Hz screen, 4 s drag, 3 runs each, median / average of the worst 5%: current home 33.3 / 34.2 ms; prototype grid 8.3 / 9.3 ms; prototype project 8.3 / 9.3 ms.
Ran the page in a small WebKit window (WKWebView, the engine Safari uses) at 1440x900 and 390x844. Scroll, hover, pinch and going to a project work, 60 fps, console clean.
Found there: clips stayed on their poster for 10 s or more. Files given as `<source>` tags with `preload='none'` did not start; the same files set through `src` started in about 30 ms.
`clips.ts` now picks webm or mp4 once and sets `src`, with mp4 as the backup. All clips move within a second. `scripts/check.sh` -> all passed; the 32 Chrome checks pass again.
**Decisions:** Current home left alone, as asked for this prototype.
**Open:** The current home uses the same tags (`project-card.tsx`): 0 of 63 videos had started after 8 s in the same WebKit window. Not confirmed in Safari itself. In the test, `load()` or `preload='metadata'` also fixed it.
Not tried: Safari itself, Firefox, a real trackpad, mouse or phone. Owner has not judged this version. Poss magazine needs a new export.

## 2026-12-29 · Builder (Claude Code) · Boot-up loading screen and a flat black void (local only)
**Asked (owner):** the load screen before home should feel like booting a computer or a terminal; remove the four lines in the top right of the background, the whole thing should feel like a void. Xcode is installed now.
**Did:** New `src/components/boot-screen.tsx` (+ css, `use-boot.ts`) replaces `LoadingScreen-v2.tsx`, on the current home and on `/lab/galaxy`. Terminal text: screen size, each project as its picture really loads, "Void open", `> ENTER`, then the old hint line. In `/lab/galaxy` the projects then come on one by one.
About 3 s on a fast connection (3.7 s before), once per visit as before; any key or click skips it; `?boot` in the address replays it; reduced motion shows the text at once.
The lines: the screen glass had a diagonal highlight so faint that it drew as four diagonal steps (from the top left), and the edge shading drew as rings all around. `/lab/galaxy` now has one flat background; edge fading and scanlines are drawn on the projects only (`shaders.ts`).
Current home: highlight off (`void-config.ts`), rings broken up with invisible grain (`playground.css`); its rounded glass and dark edges are still there.
`index.html`: dark from the first frame (it was white until the stylesheet arrived) and a dark theme colour for browser bars.
Checks: `scripts/check.sh` -> all passed. Chrome: 41 behaviour checks; 40 passed, and the scroll one only failed on a too strict zoom comparison (0.001 off while the opening drift ended; distances exact). iPhone 16 Pro simulator, Safari: boot, clips, drag, pinch and tap to a project work.
Speed, visible Chrome window, 2 runs each, median / average of the worst 5%: home 33.3 / 42.4 ms, prototype grid 8.3 / 9.3, project 8.3 / 9.3.
**Decisions:** Words, timing and layout of the boot text are a first proposal; all in `BOOT` at the top of `boot-screen.tsx`.
**Open:** Owner has not judged it. Not tried on a real phone, trackpad or mouse, or in Firefox. Poss magazine needs a new export.

## 2026-12-29 · Builder (Claude Code) · Galaxy prototype: smoother in Safari (local only)
**Asked (owner):** still somewhat choppy in Safari. Likes the new look and feel, and the boot.
**Did:** Measured in a WebKit window (Safari's engine, 1440x900@2x) while the grid moves. Three causes found:
1. Copying clip pictures to the GPU: about 230 a second, near 1 ms each and sometimes far more when the machine is busy. With copies off, movement was perfectly smooth. `clips.ts` now times its own copies: where they are expensive it does about half as many while moving, middle of the screen first, and pauses after a stall. Chrome (0.1 ms a copy) keeps every update.
2. Scrolling followed the fingers unevenly: speed changed 19% from frame to frame in a steady scroll, now 6%. `rig.ts` follows with a spring that carries its speed; `engine.ts` evens out Safari's rounded frame times.
3. The agent had left the prototype running in the iPhone simulator and the app's browser, which competed for the video decoder. Closed.
Final build, WebKit, idle machine: 60 fps, median 17 ms, slowest frame 19 ms, still and moving. The old build also held 60 fps then; on a busy machine it had 6 to 29% late frames, against 0 to 2% for the first, stricter version of this change. The final settings were not measured on a busy machine.
Chrome: 120 fps, median 8.3 ms, before the last fix below. `scripts/check.sh` -> all passed; 41 Chrome checks passed.
**Decisions:** Combining all clips into one picture was tried and is much slower in WebKit (24 to 31 ms a frame). Refreshing a clip's mipmaps less often makes it vanish in WebKit (two of three frames); do not try that again.
**Open:** Not measured in Safari itself: its test tab stayed covered. WebKit drew at 60 fps on this 120 Hz screen, so Chrome will still look smoother. Real trackpad, phone and Firefox not tried. Poss magazine needs a new export.
## 2026-12-29 · side session (Claude Code) · Home grid: smooth panning in Safari
**Asked:** Confirm in Safari that home clips stay on their poster, and fix it if so. The owner then reported that the clips move but panning is "extremely slow and laggy", and that is what was fixed.
**Did:** Safari 27.2, production build: the poster bug did not reproduce (63 of 63 clips playing in 5 loads, about 0.5 to 1.3 s after the sources attach). The earlier WKWebView result was not reproduced or explained (compiling a test window needs the Xcode license accepted).
Lag measured with a script injected by a local proxy: 60 fps standing still, 8 to 20 fps panning, freezes up to 285 ms. App code took 4 to 11 ms at worst; removing the masks, pausing all clips or blocking posters did not help. With no cards mounting, 46 fps and one freeze, when 9 leftover cards were removed.
Branch `main-site/safari-grid-lag`, commit `1d9abef`: grid cards are reused instead of unmounted (`assignSlots` in `infinite-playground-grid.tsx`), preferring a card that already shows the same project, with two parked spares per project; `project-card.tsx` resets its clip when it changes project. The barrel curve is capped past the corners so parked cards cannot fold back on screen; parked cards are `inert`.
Reuse without spares, same pan in Safari: 29 to 33 fps, time frozen per 1.5 s pan 1.3 to 1.6 s down to 0.6 to 0.9 s. With spares (final version): not measured in Safari, the window was covered; the owner tried it there and said it is smooth.
Chrome: start-up timing as before, no card added or removed while panning, all on-screen clips play after long pans, unused spares have no source, hover readout works. `scripts/check.sh` passed.
**Decisions:** Two spares per project: simulated clip reloads fall from 54% to 5% of incoming cards, for 28 more mounted cards. No spares left the remaining freezes; a full guarantee needed about 114 cards on desktop instead of 91.
**Open:** Not pushed, no PR: waits for the owner. After panning, Tab order follows card reuse, not screen position. Not tested on a real phone.
## 2026-12-28 · orchestrator (Claude Code) · MR 009 content fixes and dead files (local, not pushed)
**Asked:** Brief and build the audit's content fixes and dead files on top of `main-site/performance` (PR 10); show it on localhost before any push.
**Did:** Brief `docs/mrs/009-content-cleanup.md`, built on `claude/adoring-merkle-e7ca2e` (fast-forwarded to `22e40ff` first).
Impact pop-ups now read `accordionImpactData`; broken 404 image removed; a failed image stays invisible (no `/placeholder.svg`); "Campaig" fixed.
Deleted 3 root media scripts and their mentions, 4 unused images, 5 never-shown project images with their 10 copies (indexes renumbered in
projects 2, 3, 7, 8; a script confirmed every field still points at the same files in all 14), dead CSS (`.dark`, `.scroll-container`,
`video[preload='auto']`, `.aspect-[1/1]`, the repeated `video` rule, commented-out blocks) and unused data fields.
`scripts/image_variants.py` -> `118 images, 233 variants listed, 0 written`. `npm audit fix` -> 1 high left (`tar`); `npm ci` then
`scripts/check.sh` -> `privacy check: clean (509 files, all)`, `check.sh: all passed (no tests exist)`. Built CSS differs only by the removed rules.
Browser, old build against new at 1280x800, projects 1, 2, 3, 7, 8: same images, sizes and page heights; Impact text differs from Research
text on all five; 404 page has no page image; a forced image failure ends at `opacity-0`. Only failed requests: the two `/_vercel/` scripts.
**Decisions:** `tar` stays: it comes from `@tailwindcss/oxide` 4.1.10 and clearing it means upgrading Tailwind, which can change the CSS.
The 4 unused images are named by `tools/grid-animations/prep/prepare_assets.py`, but it reads them from commit `4378c50` (kept by tag
`archive/retro-redesign`), so the current copies were safe to delete. The handoff was not rewritten: other sessions are working in parallel.
**Open:** Owner to look, then say push (branch name `main-site/content-cleanup`, after or with PR 10). Seen, not changed: `bg-background`,
`text-muted-foreground` and `bg-muted` produce no CSS because no Tailwind theme maps them, so the intended grey text renders white (old and
new builds alike); a design call. Project 7's Problem and Process images, the shared text of projects 13 and 14, and `/contact` still wait on the owner.

## 2026-12-28 · orchestrator (Claude Code) · MR 009: main merged in
**Asked:** The coordinating session reported PR 10 squash-merged (`6000ee3`) and asked to bring `main` into the MR 009 branch.
**Did:** `git fetch`, then `git merge origin/main` conflicted in `image.tsx` and `imageManifest.json`: the squash hides that the branch already
holds those changes. Aborted, confirmed `origin/main` and `22e40ff` have the same tree, merged with `-s ours`.
**Open:** As in the entry above, except the PR now targets `main`. Nothing pushed.

## 2026-12-28 · orchestrator (Claude Code) · Correction to the two MR 009 entries
The merge in the previous entry had not happened when it was logged: `git merge` rejected the way the message was passed. It was then run as
`git merge -s ours origin/main` (`0d7e4f2`), with no file changes. Also, "built CSS differs only by the removed rules" no longer holds exactly:
Tailwind scans `docs/`, and the class names written in this log brought the unused 1/1 aspect rule back. It matches no element.
Keeping `docs/` out of the scan would be a one-line change in `src/index.css`, not made here.

## 2026-12-29 · orchestrator (Claude Code) · MR 009: PR 11 open
**Asked:** Owner: "Push and open PR".
**Did:** `git fetch` showed `main-site/content-cleanup` already on GitHub at `0fd27b2` with PR 11 open against `main` (opened 2026-12-28,
23:56 local, not by this session), so no second PR was opened. Reran `scripts/check.sh`: `privacy check: clean (510 files, all)`,
`check.sh: all passed`. PR 11 was mergeable with a green Vercel check. Updated the brief's status and pushed this entry to the PR branch.
**Open:** Merge waits for the owner's word. Phone width still not compared. Project 7's Problem and Process images, the shared text of
projects 13 and 14, and `/contact` still wait on the owner.

## 2026-12-29 · Claude Code (orchestrator, implementer agent) · MR 010: tighter project sidebar
**Asked:** Tighten the project sidebar and preview it on localhost, then stop.
**Did:** Brief `docs/mrs/010-project-sidebar.md`; the `implementer` agent built it on `main-site/project-sidebar`. Ticks are shorter (10 to 22 px, were 14 to 56), rows tighter (14 px, were 18) and the rail sits 12 px from the edge. On hover a one-line title shows; the full card returns only where it fits beside the text (`contentRef` in `chapter-scrubber.tsx` measures the room).
**Checked:** `scripts/check.sh` -> all passed. In Chrome at 10 widths, 820 to 2560 px: ticks end at least 14 px before the text (they ran up to 32 px into it), the card covers no text. Click, arrow keys, Home and End work; tick names and page layout match `main` on project 7 at 1440 px.
**Decisions:** Text margins are 48 px at 1024 and 1280 px, so the title label still covers part of one line while hovering (at most 133 px, was 312).
**Open:** Owner to look on localhost; not pushed. The windows build (`main-site/pages-any-container`) edits the same two files, so whichever merges second takes `main` in first.

## 2026-12-29 · builder (Claude Code) · MR 017: pages and the home grid run in any container
**Asked:** Owner: "Start step 1" of `docs/plans/windows-build.md` (brief `docs/mrs/017-pages-any-container.md`).
**Did:** Pages now measure and scroll through a context (`src/lib/page-scroller.ts`) and sit in `PageFrame`, which replaces the `#root` rule. Their
breakpoints are container queries. The section rail looks up headings inside its own page. The home grid takes `onOpen` and `paused`.
Built site before against after, headless Chrome, 6 addresses at 16 widths from 375 to 1700 px: 13,846 elements compared, 0 moved more than 1 px, same
image files, same page heights. Rail on projects 1 and 13: same positions and sections. Home: drag, click, Enter and double tap work as before; pressing
the navigation no longer drags the grid (intended). Temporary checks, not committed: two 700 px boxes lay out as a 700 px screen; rails in two 1100 px boxes
stay independent; `paused` takes 63 playing videos to 0, cards stay, also after a tab switch. `scripts/check.sh`: `all passed (no tests exist)`.
**Decisions:** Differences from the brief are in its review notes. The main one: the old `container` class did narrow pages at some widths, so
`page-column` keeps that.
**Open:** Not pushed; the owner looks on localhost first. Not checked in Safari, Firefox or on a real phone. Seen, not changed: `/projects/2` is 258 px too wide
at 375 px (the type tester's controls), as before.

## 2026-12-29 · builder (Claude Code) · MR 017: pushed, PR open
**Asked:** Owner: "Push step 1".
**Did:** `main` unchanged since the branch was cut. Diff read in full, `scripts/check.sh` rerun, branch pushed and PR opened.
**Open:** Merge waits for the owner. PR 12 (`main-site/project-sidebar`) changes the same rail wrapper and hover card, so whichever merges second needs a merge by hand.

## 2026-12-29 · Builder (Claude Code) · The galaxy prototype becomes the home (local only)
**Asked (owner):** Safari is "smooth now"; then "Make it the home", on localhost first.
**Did:** Merged `origin/main` (PRs 11, 13, 14) into the branch, no conflicts. `/` now shows `src/features/galaxy/galaxy-page.tsx`. `/lab/galaxy` redirects to `/`. The previous home moved to `src/pages/old-home.tsx` at `/lab/old-home`. Pressing the logo while already home zooms back out to all projects, without the page curtain. The menu is flat on the home, as it was in the prototype; its tilt belonged to the old home's curved glass. `window.__galaxy` (for the measuring scripts) exists on localhost only. README updated.
Checks: `scripts/check.sh` -> all passed. Chrome: 16 of 16 new checks (links, logo, going back, direct addresses, 404, reduced motion) and 40 of 41 earlier ones; the other tested the old home's boot with reduced motion, which the new home skips, and still holds at `/lab/old-home`. Safari's engine: 60 fps, p95 18 ms while moving. iPhone simulator: home loads and shows its projects.
**Decisions:** The old home stays until the owner says to remove it. It is not linked, but would be public once this is live.
**Open:** Not pushed, no PR. Not tried on a real phone. Visitors with reduced motion now get a plain list and no boot. Poss magazine needs a new export. Before going live: keep or remove `/lab/old-home`.

## 2026-12-29 · Builder (Claude Code) · New home: pull request opened
**Asked (owner):** "Open the PR", after being told it would not be merged and that the code becomes public.
**Did:** Pushed the branch as `main-site/galaxy-home` and opened PR 15 against `main`. Its Vercel checks passed. Not merged.
**Open:** Owner tries the preview on a real phone, decides whether `/lab/old-home` stays, and exports Poss magazine again. Merge only when the owner says so.

## 2026-12-29 · Builder (Claude Code) · New home: the old home's address removed
**Asked (owner):** The preview "runs well" on their phone. They had been told that `/lab/old-home` would then come out of PR 15, before asking about merging.
**Did:** Removed `src/pages/old-home.tsx`, its route, the menu tilt only it used, and `VOID.crt.navStrength`. `/lab/old-home` is now a 404. README updated.
`scripts/check.sh` -> `privacy check: clean (528 files, all)`, `check.sh: all passed`. Headless Chrome on the built site: 16 of 16 navigation checks; 32 of 33 interaction and boot checks. The other expects a boot screen with reduced motion, which the new home skips by design.
**Decisions:** The old grid's components stay in `src/components/playground/`, used by no page. The home still uses that folder's data, config and CSS, so clearing the rest is a separate cleanup.
**Open:** Merge PR 15 only when the owner says so. Poss magazine needs a new export. `docs/plans/windows-build.md` expects the home to take `onOpen` and `paused`; the new home does not have those props yet.
## 2026-12-29 · builder (Claude Code) · MR 018: new logo, dock and search
**Asked:** Owner: "Approve and build" (brief `docs/mrs/018-logo-dock-search.md`, step 2 of `docs/plans/windows-build.md`).
**Did:** `src/features/shell/` holds the logo, dock and search from the prototype; `Layout.tsx` wraps every page in it and `NavigationMenu.tsx` is gone.
Opened pages start at their top, Back returns to the earlier place. The loading screen tells the dock when it ends (`src/lib/intro.ts`).
About and project 2 were wider than a phone screen, which pushed the dock off the corner; their rows now wrap on narrow screens.
Built site before against after, headless Chrome: 7,999 elements in 60 page and width combinations, nothing moved more than 1 px except those two pages on
narrow screens. Mouse, keyboard, touch (320 and 375 px), reduced motion, loading screen and pop-up checks pass, console clean. iPhone simulator, Safari:
dock, search with typing, project to project and home work. `scripts/check.sh`: `all passed (no tests exist)`.
**Decisions:** Closing search puts the page back where it was, because the iPhone keyboard scrolls it. Other notes are in the brief.
**Open:** Not pushed; the owner looks on localhost first. Lighthouse mobile on project 1 is 83, was 84. Not checked in desktop Safari, Firefox or on a real phone.
PR 12 (`main-site/project-sidebar`) still conflicts with `main`. `public/sago-logo-96.webp` and its `vercel.json` rule are unused now.

## 2026-12-29 · builder (Claude Code) · MR 018: line removed, pushed, PR open
**Asked:** Owner, after seeing it on localhost: "get rid of the vertical line between about and the magnifying glass, then push step 2".
**Did:** Removed the line. About and search now sit 8 px apart, 4 px on phones, the same as the space around them; measured at 320, 375, 820, 1068 and 1440 px.
Mouse, keyboard, touch, reduced motion, loading screen and pop-up checks rerun on the new build, all pass. `scripts/check.sh`: `all passed (no tests exist)`.
`main` unchanged since the branch was cut. Branch pushed and PR opened.
**Open:** Merge waits for the owner. The rest of the previous entry's open points still stand. The windows prototype still draws the line; step 4 must leave it out.
## 2026-12-29 · orchestrator (Claude Code) · MR 010: main merged in, PR 12 merging
**Asked:** Owner: "Merge the sidebar once Vercel's check passes".
**Did:** Vercel was green, but PR 13 and PR 14 had merged first and `projects-page.tsx` conflicted. Took `main`'s version of the page and put the
sidebar changes back on it. The rail now sits at one distance from the edge, so its second width step (1280 px) went.
**Checked:** `scripts/check.sh` -> `privacy check: clean (517 files, all)`, `check.sh: all passed`. In Chrome at 10 widths, 820 to 2560 px, against a build
of `main`: same tick gap (14 px), label cover (133 px at 1280, 53 at 1440, 5 at 1536, 0 from 1728) and card sizes as the approved version; page
layout and tick names on project 7 identical to `main`; click, arrow keys, Enter, Home and End work.
**Open:** Not checked in Safari or Firefox, nor inside a container smaller than the screen. PR 15 (new home) is open and separate.
## 2026-12-29 · Builder (Claude Code) · The galaxy prototype becomes the home (local only)
**Asked (owner):** Safari is "smooth now"; then "Make it the home", on localhost first.
**Did:** Merged `origin/main` (PRs 11, 13, 14) into the branch, no conflicts. `/` now shows `src/features/galaxy/galaxy-page.tsx`. `/lab/galaxy` redirects to `/`. The previous home moved to `src/pages/old-home.tsx` at `/lab/old-home`. Pressing the logo while already home zooms back out to all projects, without the page curtain. The menu is flat on the home, as it was in the prototype; its tilt belonged to the old home's curved glass. `window.__galaxy` (for the measuring scripts) exists on localhost only. README updated.
Checks: `scripts/check.sh` -> all passed. Chrome: 16 of 16 new checks (links, logo, going back, direct addresses, 404, reduced motion) and 40 of 41 earlier ones; the other tested the old home's boot with reduced motion, which the new home skips, and still holds at `/lab/old-home`. Safari's engine: 60 fps, p95 18 ms while moving. iPhone simulator: home loads and shows its projects.
**Decisions:** The old home stays until the owner says to remove it. It is not linked, but would be public once this is live.
**Open:** Not pushed, no PR. Not tried on a real phone. Visitors with reduced motion now get a plain list and no boot. Poss magazine needs a new export. Before going live: keep or remove `/lab/old-home`.

## 2026-12-29 · Builder (Claude Code) · New home: pull request opened
**Asked (owner):** "Open the PR", after being told it would not be merged and that the code becomes public.
**Did:** Pushed the branch as `main-site/galaxy-home` and opened PR 15 against `main`. Its Vercel checks passed. Not merged.
**Open:** Owner tries the preview on a real phone, decides whether `/lab/old-home` stays, and exports Poss magazine again. Merge only when the owner says so.

## 2026-12-29 · Builder (Claude Code) · New home: the old home's address removed
**Asked (owner):** The preview "runs well" on their phone. They had been told that `/lab/old-home` would then come out of PR 15, before asking about merging.
**Did:** Removed `src/pages/old-home.tsx`, its route, the menu tilt only it used, and `VOID.crt.navStrength`. `/lab/old-home` is now a 404. README updated.
`scripts/check.sh` -> `privacy check: clean (528 files, all)`, `check.sh: all passed`. Headless Chrome on the built site: 16 of 16 navigation checks; 32 of 33 interaction and boot checks. The other expects a boot screen with reduced motion, which the new home skips by design.
**Decisions:** The old grid's components stay in `src/components/playground/`, used by no page. The home still uses that folder's data, config and CSS, so clearing the rest is a separate cleanup.
**Open:** Merge PR 15 only when the owner says so. Poss magazine needs a new export. `docs/plans/windows-build.md` expects the home to take `onOpen` and `paused`; the new home does not have those props yet.

## 2026-12-29 · Claude Code (orchestrator, implementer agent) · MR 019: project pages load like the boot screen (prototype)
**Asked:** Owner: "Prototype loading for the project pages, matching the terminal boot screen", then "go ahead with this plan".
**Did:** Brief `docs/mrs/019-project-loading.md`, on `main` with `main-site/galaxy-home` merged in. `loading-screen.tsx` replaces the pixel wipe behind the same
`navigate` handle: a typed command, then Project, Year, Page and Picture lines that say OK only once true. Repeat opens and other pages show the command only.
**Checked:** Production build in headless Chrome: first open lifts at 697 to 720 ms (limit 900), repeat at 378 to 395 (450), About 372 to 387, home 324 to 350.
Slow code and slow pictures hold the matching line; a picture stuck for 4 s lets the page open. Blocked code shows a retry. No picture is downloaded twice. The home's
boot screen has identical last-frame screenshots at three sizes. `scripts/check.sh`: all passed.
**Open:** The owner looks on localhost; not pushed. Needs PR 15 first. Not tried in Safari, Firefox or on a phone.

## 2026-12-29 · Claude Code (orchestrator, implementer agent) · MR 021: search and sharing
**Asked:** Owner: "go ahead with this plan"; this is its SEO and sharing step.
**Did:** Brief `docs/mrs/021-seo-sharing.md`, built on `main-site/seo-sharing`. `src/lib/page-meta.ts` holds the facts of all 17 addresses; the build
(`scripts/page_files.ts`) writes an HTML file for each with title, description, canonical and share tags, plus `404.html`, `robots.txt` and
`sitemap.xml`. `scripts/share_images.py` made 15 share pictures (28 to 198 KB). `vercel.json` lost its catch-all rewrite.
**Checked:** On a local server that follows `vercel.json`: 17 addresses answer 200 with unique titles; unknown pages, unknown projects and missing media
answer 404; `/about/` goes to `/about`. All pages open directly and by clicking without console errors. Against a build of `main` at 1440 px, 0 elements moved.
**Decisions:** Project text is the owner's own, unedited. Titles of projects carry no site name. The `/lab/galaxy` redirect is temporary (307).
**Open:** Not pushed. The owner approves the wording listed in the brief. Real 404s need the Vercel preview. A new page now needs an entry in
`page-meta.ts`, or its address answers 404.
## 2026-12-29 · builder (Claude Code) · MR 018: main merged in, smaller resting logo
**Asked:** Owner: "Merge step 2", then: "the logo when unhovered looks a bit large in comparison to the items on the right side, they need to be consistent".
**Did:** PR 12 had merged first, so PR 16 conflicted, in this log only; `main` merged into the branch, both sides' entries kept. The resting logo is now
10.7 px high (was 16), as tall as the drawn magnifying glass, with 14 px on both sides. Full size unchanged.
**Checked:** Behaviour checks on the combined build pass, also the new section rail on project 1 at 1024 and 1440 px next to the dock and search.
`scripts/check.sh`: `all passed (no tests exist)`.
**Decisions:** 12 px (the icon's box) still looked bigger than the icon, because the logo is solid. On screens that are not high density its stripes blur at rest.
**Open:** The merge of PR 16 waits until the owner has seen the new size on localhost; these commits are not pushed yet.

## 2026-12-29 · builder (Claude Code) · MR 023: About page as tiles
**Asked:** Brief `docs/mrs/023-about-tiles.md`: write the owner's chosen About prototype (`a4d1ff3`) properly.
**Did:** `src/features/about/` has one file per tile, `data.ts`, `weather.ts`, `hooks.ts` and `about.css` (class prefix `about-`); `src/pages/about.tsx` only
mounts it. `calendar-heatmap.tsx` is gone; the `react-day-picker` package stays, now unused. README and About's search keywords updated.
**Checked:** Built site against the running prototype, headless Chrome. Screenshots at 375, 768, 1100, 1440 and 1920 px: same page sizes, no difference apart from
the dock's search icon (from `main`) and faint rounding on a few lines in some runs; videos hidden for this. 26 texts read during the same mouse
tour are identical. 21 widths from 320 to 1920 px: no sideways scroll, nothing cut off, layout shift at most 0.0001 (the site font arriving in one line).
Keyboard, touch at 375 px (tap, slide, and a scroll started on every tile), reduced motion, video loading, new-tab clicks and 375, 700 and 1150 px boxes in a wide
window pass. Weather blocked, hanging, failing or malformed: the tile shows the time; Chrome itself still logs a failed request. axe: 0 violations.
A separate Python count agrees: 232 sessions, 684 hours, tools 14, 12, 10, 7, 5, 2. `scripts/check.sh`: `all passed (no tests exist)`.
**Decisions:** On screens under 352 px the results squares and the alphabet are smaller than in the prototype, where they ran past the edge at 320 px. The Uptime and Toronto
charts are sliders to a screen reader. What a finger picks there stays until the next touch elsewhere. The logo and the hundred squares are buttons, so
the keyboard gets what hovering shows. The typeface waits for its font instead of showing in another one first.
**Open:** Not pushed; the owner looks on localhost first. Not checked in Safari, Firefox or on a real phone. On touch, a result's "before" state is not
reachable, as in the prototype.

## 2026-12-29 · orchestrator (Claude Code) · MR 023: reviewed
**Asked:** Owner, on the About prototype: "Yes, build it".
**Did:** Read the whole diff against the brief. Two fixes: Uptime's squares on tablets (5 px, now 9 to 11) and the "before" of the two "less" results (0%, now 100%).
**Checked:** Chrome at 320, 375, 700, 768, 820, 1024, 1100, 1440 and 1920 px: no sideways scroll, nothing cut off. Mouse, touch and keyboard pass; 28 tab stops.
`scripts/check.sh`: `privacy check: clean (560 files, all)`, `all passed (no tests exist)`.
**Open:** Not pushed; the owner looks on localhost first. Not checked in Safari, Firefox or on a real phone.

## 2026-12-29 · orchestrator (Claude Code) · MR 023 merged and live
**Asked:** Owner: "Push it", then "Merge when it passes" (PR 17).
**Did:** Vercel's check passed; squash-merged PR 17 (`ab1d669`). The deployment succeeded.
**Checked:** www.sagomade.com/about in Chrome at 375, 768 and 1440 px: no sideways scroll, nothing cut off, clean console; mouse, touch and keyboard pass; projects open and Back returns.
Lighthouse on the live page: mobile 93 and 90 (one run of the old page: 87), desktop 99, accessibility 100, best practices 100, layout shift 0. SEO 82: no page description, no `robots.txt`.
Mobile LCP 2.9 and 3.1 s (old page 3.6 s). Page weight 526 KB (old page 435 KB).
**Decisions:** MR 020 (`main-site/about-widgets`) is superseded by MR 023 and will not be pushed.
**Open:** Not checked in Safari, Firefox or on a real phone. `react-day-picker` is unused; remove the package in a later MR. The SEO points are fixed on `main-site/seo-sharing` (MR 021), local, waiting for the
owner's OK on the wording. Also local: `main-site/project-loading` (MR 019, needs PR 15 first) and `main-site/pr-checks` (MR 022). PR 15 (new home) conflicts with `main`.
## 2026-12-29 · orchestrator (Claude Code) · MR 021: brought up to date, shown to the owner
**Asked:** Owner: "Show me", on seeing the search and sharing update on localhost.
**Did:** Merged `main` (new shell, MR 023) into the branch; one conflict, the imports in `Layout.tsx`. New wording in `src/lib/page-meta.ts`: the home title and description name the owner, and
About uses its page's intro line.
**Checked:** Local server that follows `vercel.json`: 17 addresses with a unique title, description, canonical address and share picture, 0 failures; unknown pages, project ids and media answer 404.
The tab title follows tiles, search, the dock, Back and Forward. With motion reduced, every element on 17 addresses sits where it does on `main`.
`scripts/check.sh`: `privacy check: clean (580 files, all)`, `all passed (no tests exist)`.
**Open:** Not pushed; the owner has to approve the wording. The Vercel preview has to prove the real 404s. Addresses are case sensitive now: `/About` answers 404.

## 2026-12-29 · orchestrator (Claude Code) · MR 021 merged and live
**Asked:** Owner: "Push it", then "Merge it" (PR 18).
**Did:** Tested the Vercel preview (48 addresses, all as intended), squash-merged PR 18 (`60e0ffb`). The deployment succeeded.
**Checked:** www.sagomade.com: 17 addresses with a unique title, description, canonical address and share picture; unknown pages, project ids and media answer 404; the tab title follows navigation.
Lighthouse SEO 100 on `/`, `/about` and `/projects/12` (About was 82).
**Open:** Project 3's text still reads "felt intentional and beautifully"; the owner has not decided. Its description shows it in previews. Local and not pushed: MR 019 (needs PR 15) and MR 022.
PR 15 (new home) conflicts with `main`.
## 2026-12-29 · orchestrator (Claude Code) · New home (PR 15) fitted to the live site
**Asked:** Owner: "Yes, show me", on fitting the new home to the live site and seeing it on localhost.
**Did:** Merged `main` (header, About, search and sharing) into the new home. Three things that did not fit are fixed: the logo pressed while already home zooms back out again (`Shell.tsx` ignored
it); the home leaves the keys alone while search is open (the arrows moved the grid instead of the text cursor); the boot screen tells the header when it is up.
`NavigationMenu.tsx` and `LoadingScreen-v2.tsx` are gone.
**Checked:** Chrome on a local server that follows `vercel.json`: 27 of 27 checks on boot, zoom, scroll, search, projects and Back, dock, phone touch and reduced motion. 17 addresses keep their own title and
picture. With motion reduced, contact, the projects and the 404 page sit as on the live site. `scripts/check.sh`: `all passed (no tests exist)`.
Lighthouse mobile, compressed like Vercel, two runs each: today's home 92 and 91, new home 81 and 80. First text at 2.2 to 2.3 s on both; the largest text of the new home is the hint line, which arrives with
the 3D code (4.7 s). Download 1.8 MB, today's home 5.5 to 6.7 MB.
**Open:** Not pushed; the owner looks on localhost first. Safari and a real phone were checked before this merge, not after. `infinite-playground-grid.tsx` and `typing-animation.tsx` have no user left; remove them after
this lands.

## 2026-12-30 · orchestrator (Claude Code) · New home merged and live (PR 15)
**Asked:** Owner: "Push it", then, after trying the preview, "I tried it, merge".
**Did:** Pushed the version fitted to the header, tested the Vercel preview, squash-merged PR 15 (`725fea8`). The deployment succeeded.
**Checked:** www.sagomade.com in Chrome: boot screen, zoom, logo, scroll, search, projects and Back, dock, phone touch and reduced motion all pass; 17 addresses keep their own title and picture; About works.
Lighthouse on the live home: mobile 85 and 83, desktop 99; accessibility, best practices and SEO 100. Mobile LCP 4.0 and 4.2 s, the hint line that arrives with the 3D code.
**Open:** `infinite-playground-grid.tsx`, `typing-animation.tsx` and the `react-day-picker` package have no user left; remove them in one small MR. MR 019 (project loading, local) can now be fitted to `main`. MR 022 is
local too. Project 3's text still reads "intentional and beautifully".
## 2026-12-30 · orchestrator (Claude Code) · MR 019: loading screen fitted to the live site
**Asked:** Owner: "Yes, show me", on fitting the project loading screen to the live site and seeing it on localhost.
**Did:** Merged `main` (header, About, search and sharing, new home) into the branch. `PageSlot` sits inside `Shell` and `LoadingScreen` after it; the boot screen still tells the header when it is up;
`PixelPageTransition.tsx` and `NavigationMenu.tsx` are gone. No change to the loading screen itself.
**Checked:** Headless Chrome on the built site, local server that follows `vercel.json`. From click to the dark lifting: first open of a project 691 to 718 ms (limit 900), repeat opens and other pages 336 to 381 ms
(limit 450). Opened from the grid, search, the dock, the logo and an About square; double click, taps, keys, wheel, Back and Forward; Cmd+K does nothing while the screen is up. `Page` and `Picture` say OK only
after the file arrived; a stuck picture lets go after 4 s; blocked page code shows "Not loaded" and a key press recovers. The boot screen passes through the same 26 states as on `main`, same picture.
No image downloaded twice on two projects. Home 27 of 27 checks, 17 addresses keep their own title and picture, 16 pages sit where they do on the live site.
Lighthouse mobile on `/projects/7`, one run each: `main` 92, this branch 93. `scripts/check.sh`: `privacy check: clean (596 files, all)`, `all passed (no tests exist)`.
**Open:** Not pushed; the owner looks on localhost first. Not checked in Safari, Firefox or on a real phone. `gsap` has no user left in `src/`; remove the package in the clean-up.
## 2026-12-30 · builder (Claude Code) · Dock: larger at rest, smaller movement
**Asked:** Owner: "I want to update the nav expanding on hover, it needs to feel smoother and have less travel, also on rest state the items are quite small, it needs to be more legible".
**Did:** The logo and dock rest at 7/8 of their full size (was 2/3): About is 13 px, was 10. The logo goes from 14 to 20 px high, was 10.7 to 24, now the same on phones and desktops.
Growing takes 0.7 s, was 0.6.
**Checked:** No frames were dropped before either; the size of the movement was the problem. On hover About moves 16 px, was 40, and at most 1.3 px between two frames, was 4. Behaviour
checks pass on a build of current `main` with this change (mouse, keyboard, touch at 320 and 375 px, reduced motion, pop-up). `scripts/check.sh`: `all passed (no tests exist)`.
**Decisions:** The logo's full size went from 24 to 20 px, otherwise it would still grow far more than the items beside it.
**Open:** Branch `main-site/dock-rest-size`, not pushed; the owner looks on localhost first. Not checked in Safari, Firefox or on a real phone.

## 2026-12-30 · builder (Claude Code) · MR 024: pages open over the home, minimise to the dock
**Asked:** Owner approved brief 024 and asked to merge PR 20 first, then to see this step on localhost before anything is pushed.
**Did:** PR 20 merged (`ce16d67`), live site checked. Then step 4 of `docs/plans/windows-build.md`: the home stays alive behind the pages and rests while one covers it; pages grow out of what was
pressed, can be minimised or closed from the dock, and come back as they were left; open pages come first in search. The browser's address is the only source of truth (`pages-state.ts`, 17 tests, now part of
`scripts/check.sh`). `transitionRef.ts` and `Layout.tsx` are gone: a plain link or `navigate()` is enough to open a page.
**Checked:** Headless Chrome on the built site. Opening, minimising, switching and closing: no frame over 17 ms on the last run (one frame of 33 ms in the run before). First opening lifts 0.59 s after the click
(limit 0.9), About 0.40 s (limit 0.45). Covered home: 0 frames, 0 videos. Pages behind another: 0 frames of work. Scroll place, typed text and sliders kept. Double click, back while
opening or closing, blocked page code, unknown addresses, reduced motion, no WebGL. 15 pictures in the dock at 768, 820 and 1440 px, no overlap with the logo; 320 and 375 px with one page open.
17 addresses at 1440 and 375 px: 1,298 elements, none moved against the build before. Shared project link: no 3D code, no home videos.
iPhone 16 Pro simulator (iOS 18.6): address bar folds, back swipe, turning the home sideways, 14 projects in a row without a reload.
Lighthouse mobile, median of three, main and this branch: home 79 and 79, project 1 83 and 84; layout shift at most 0.018. First-load script +5.8 KB compressed.
**Decisions:** The logo and dock stay visible above the page while it loads; PR 20's loading screen covered them. The dock keeps 112 px free beside the logo, because its outline needs that to draw fully; pictures
that do not fit scroll sideways. After a tap, click or swipe the focus ring stays hidden; it shows for keyboard users.
**Open:** Branch `main-site/pages-over-home`, not pushed; the owner looks on localhost first. Not checked in Safari on a Mac, in Firefox or on a real phone.
## 2026-12-30 · orchestrator (Claude Code) · MR 025: About leads with what he builds
**Asked:** Owner, over five rounds on localhost: start with the products he builds, a typeface tile that is fun to use, games to take over and play, an interactive sentence, tiles that adapt to
every width. Last round: the arrows should play the games "like a controller" and "feel smooth"; the other words stay visible on hover; smaller text. Then "Push, real names".
**Did:** New in `src/features/about/`: `Arcade.tsx` and `games.ts` (four games on one board), `scenes.ts` (nine word animations), `shapes.ts` and `heap.ts` (letters as solid pieces with their own physics),
`StackGame.tsx`, `Commits.tsx`, `Build.tsx`, `builds.ts` (products). `Uptime.tsx` works out its columns from its box. Brief: `docs/mrs/025-about-builds.md`.
**Checked:** Chrome at 340 to 1920 px: no sideways scroll, nothing cut off. Each game ran ten simulated minutes on six board shapes. Keys, touch at 375 px, Tab and reduced motion pass. A game takes under
3 ms of work a frame. `scripts/check.sh`: `all passed (no tests exist)`.
**Decisions:** What moves is drawn between the squares of the board, what stands still on them: jumping from square to square was what felt rough. The mouse only says that the arrow keys are meant for the game.
Match Point's client is not named anywhere.
**Open:** Not checked in Safari, Firefox or on a real phone. The last measurements ran at 30 frames a second, because the computer was saving battery. The search description of About still says "I make typefaces, packaging, books, brands
and websites", the old opening line; new wording is the owner's to choose.

## 2026-12-30 · orchestrator (Claude Code) · Loading screen and About with his products are live
**Asked:** Owner: "Merge both" (PR 20, loading screen, and PR 21, About).
**Did:** PR 20 was already merged from the owner's account when this session got to it (`ce16d67`). Merged `main` into `main-site/about-builds`, ran `scripts/check.sh` (`all passed (no tests exist)`), waited for
Vercel on that exact version, then squash-merged PR 21 as `8b6ef16`.
**Checked:** On www.sagomade.com in Chrome: About shows the new sentence and games, an arrow key takes over a game, a word opens its project through the loading screen, Back returns, no page errors.
**Open:** Safari, Firefox and a real phone. About's search description still has the old opening line. The windows work continues from `main`.
## 2026-12-30 · orchestrator (Claude Code) · MR 026: remove what the old home left behind
**Asked:** Owner: "Yes, clean up", on removing the leftover files and packages.
**Did:** Looked for every file in `src` that the entry cannot reach and every package nothing imports. Removed the old home grid (4 files), `typing-animation.tsx`, `gsap` and `react-day-picker`. In shared files, removed the
old grid's styles (`playground.css` keeps only the Geist Mono fonts), its layout code in `grid-data.ts` and the unused settings in `void-config.ts`. README and the implementer's notes follow.
**Checked:** 18 addresses at 1440 and 375 px, before against after, with time and chance fixed: the phone size is identical, and on the desktop only the resting header differs, as it also does between two runs of the old
version. The home's readout types the same text. No page errors. `scripts/check.sh`: `all passed (no tests exist)`.
**Decisions:** The layout code went too: it still ran on every page and stored `gridLayoutSeed` in the visitor's session for a grid that is gone. Styles are 5.8 kB smaller before compression, scripts 0.6 kB; the
gain is less code, not speed. `src/features/retro/` stays, with `@react-three/fiber` and `@fontsource-variable/geist`, which only it needs.
**Open:** What to do with the retro intro scene.

## 2026-12-30 · orchestrator (Claude Code) · The clean-up is live
**Asked:** Owner: "Merge it" (PR 22).
**Did:** Waited for Vercel on the branch, squash-merged PR 22 as `9aae159`, waited for the live deployment.
**Checked:** On www.sagomade.com in Chrome: the home readout types its text in Geist Mono, `gridLayoutSeed` is no longer stored, About, its games, the loading screen and Back work, no page errors.
**Open:** What to do with the retro intro scene. Next in the plan: pages over the home (own session, in progress), then one pilot project as a story.
## 2026-12-30 · builder (Claude Code) · MR 024: brought up to date with the new About page
**Asked:** The audit session reported that PR 21 (About) and PR 22 (clean-up) are on `main`.
**Did:** Merged `main` (`9aae159`) into the branch. One conflict: the old home grid, removed on `main`, stays removed. Escape now reaches a page before the shell (`Shell.tsx` always listens last), and the About
game marks the Escape it uses: the first press gives the game back, the next one minimises About.
**Checked:** Headless Chrome on the built site: Escape in a game taken by mouse and by keyboard, also after About was minimised and brought back; arrows and Space play without scrolling; a project opened from the
About sentence and back; 0 frames of work while About is hidden, its board drawn at the same size after. 17 addresses at 1440 and 375 px against the new `main`: 1,370 elements, none moved.
**Open:** Not pushed; the owner looks on localhost first. Lighthouse was measured before this merge.

## 2026-12-31 · builder (Claude Code) · MR 027: one button style
**Asked:** Owner, over four rounds on localhost: keep the buttons retro without the stripes, moving icons, only an outline at rest, "Subtle" echo lines, a smooth reaction to the pointer, and pixels that build the
button and are created from its outline. Then: "Build it in".
**Did:** `PageButton` (`page-button.tsx`, `.css`, `page-button-icons.tsx`) with its hover in `pixel-face.ts`, used by the project pages, their pop-ups and the typeface tester. The download is a real link. Removed the
three old button files and two packages nothing else used. Brief 027 and step 3 of the plan rewritten to the approved design. The tester's lower controls stack below 768 px: on phones
its facts lay over the options, also on `main`.
**Checked:** Headless Chrome on the built site against `main`: 14 projects at four widths, mouse, touch, Tab, pop-up, tester, reduced motion, 200% zoom, minimising a page while a button is hovered. Dock, logo, About,
contact and 404 are identical; project pages only move up or down. No frame over 20 ms, no console errors. First load +0.1 kB script and +0.2 kB styles, compressed. `scripts/check.sh: all passed`.
**Decisions:** Words flip from light to dark with `mix-blend-mode: difference`, so they stay readable while pixels pass behind them. A canvas mask made from an empty path changes nothing, so the canvas is cleared in the
first frames; without that the whole button flashes. The canvas is emptied at rest.
**Open:** Not pushed; the owner looks at the finished branch first. Not checked in Safari, Firefox or on a real phone. Download My Catalogue no longer stands out as the main button. The samples stay on the local
branches `claude/button-style-sample` and `claude/relaxed-mclean-dbd9d4`.

## 2026-12-31 · builder (Claude Code) · Brief 029: pages as small windows
**Asked:** Owner missed the third window button in the dock (make smaller), then: "Write the brief".
**Did:** Wrote `docs/mrs/029-small-windows.md` (step 5 of the windows plan) from the prototype, today's shell and the pages. Plan: step 3 marked merged, step 5 points to the brief.
**Checked:** Read what the site does now: only one page can show at a time (`layers.ts`), the home is `inert` behind any page, and contact, 404, the loading screen and `about.css` still measure the screen.
The section rail and the reading effects of MR 028's article already follow the page; the article's picture sizes do not.
**Decisions:** None by the owner yet. The number is 029 because 028 is the Espacio Ideal article on `main-site/story-espacio-ideal`.
**Open:** The owner approves the brief and its three decisions. The pages part waits for MR 028, which changes the same file.

## 2026-12-31 · Claude Code (builder) · Step 5, first version: one page as a small window

**Asked:** "Approve and build" for brief 029, all three decisions as written. Show a first version on localhost before adding several windows.
**Did:** Parts 1 and 2 of the brief, on `main-site/small-windows`, local only.
- State: `pages-state.ts` keeps which open pages are small, `layers.ts` can show several at once, `window-rects.ts` has sizes and places. 13 new tests.
- `use-window-frame.ts`: shrink, full again, drag, resize from eight sides, arrow keys. `reading-place.ts` holds the paragraph at the top. One element for both shapes, so nothing
  is rebuilt. `Shell.tsx`, `OpenPages.tsx`, `SystemBar.tsx` (the middle button), `movement.ts`, `shell.css` follow.
- The home stays alive around a window and rests while one moves (`engine.ts`: the pointer over a window points at nothing in the home).
**Checked:** 30 tests. In headless Chrome against a build: every action by mouse and keyboard, tablet by touch, phone, 404, reduced motion, shared link, Deep Dive, typed text, back,
too small a screen and back; console clean. Frames at 1440 px on projects 1 and 2 and About, one window: none over 20 ms for shrink, drag, resize and grow. The 14 project pages
have every part in the same place as on `main` at 1440 and 375 px. First load +3.6 KB script, +0.4 KB styles, compressed.
**Decisions:** The home waits to start until a page from a shared link has finished shrinking. After shrinking, a mouse user's keys scroll the page; a keyboard user lands on the title bar.
**Open:** Part 3: several windows with care (two work already), pages at small widths, Tab order; waits for MR 028. Safari and a real tablet not tried. The dock grows under a resting pointer:
after about 0.2 s the middle button has moved and Close lies there; the live dock moves the same way.

## 2026-12-31 · Claude Code (builder) · Step 5: the small window no longer flickers

**Asked:** Owner, after trying the first version: "it flickers a lot when using make smaller button, when moving around the window, when interacting with it, feels broken".
**Did:** On `main-site/small-windows`, local only. Causes, found by recording the frames shown:
- The page was laid out again for every width on the way, so its columns, pictures and bottom blur jumped. Now it is laid out once, for where it goes, and scaled there, while a copy of the old
  layout dissolves over it (`use-window-frame.ts`). In a small window the columns follow every pixel of a resize.
- The home stopped and started with every drag, leaned with the pointer and dimmed all projects but the one passed over. Beside a window it now keeps running, stays level and does not dim
  (`setCalm` in `engine.ts`).
- One movement interrupting another moved the text: motion's `stop()` can send one more update. Late updates are dropped.
**Checked:** Frames recorded again in headless Chrome for shrink, drag, resize and the pointer over and around the window; shrink and full again in Safari on a simulated iPad, plus one finger drag. All window
tests again (mouse, keyboard, touch, phone, reduced motion, shared link, typed text), 30 unit tests, `scripts/check.sh: all passed`. The 14 project pages lie as on `main` at 1440 and 375 px.
Frames at 1440 px: projects 1 and 2 none over 20 ms; About one or two of 33 to 50 ms as a change starts.
**Decisions:** Differs from decision 1 of brief 029: the home no longer rests while a window is dragged or resized, because the stopping and starting was part of the flicker. The owner still has to confirm.
**Open:** Not tried in the owner's own Chrome window. Part 3 as before.

## 2026-12-31 · Claude Code (builder) · Step 5: the flicker, second round

**Asked:** Owner: "still flickers, it was working way before, why is it broken now? also when I hit the middle button, it also triggered the project load animation".
**Did:** On `main-site/small-windows`, local only. Seen in a real Chrome window on a page opened by its own link; the checks before used headless Chrome, started at the home and skipped the start-up screen.
- The home started behind the window with its start-up screen, which covered everything. Behind a window it now only fades in (`use-boot.ts`, `wake` in `engine.ts`).
- The dissolving copy of the page from the round before was too heavy: the screen went black for a moment, with pauses up to 0.3 s. It is gone. The page is only scaled.
- The blur at the bottom showed as a grey band while the page changed shape. It rests until the page has arrived.
- At the top of a page what is in the middle of the screen keeps its place as the change starts, and slides over.
- About: the game started again with its growing squares at every new size; now it is there at once (`Arcade.tsx`, two lines).
**Checked:** Real Chrome windows, 1440 x 900: projects 2 and 3 and About by their own link as a first visit, and shrink, drag, resize, scroll, pointer over and around, full again on project 3. No blank frame;
nothing over 20 ms on project 3 except two frames of up to 42 ms while scrolling, as in the first version; About at times one frame of 42 ms as it shrinks. All window tests, 30 unit tests, the 28 page
layouts as on `main`, `scripts/check.sh: all passed`.
**Decisions:** As before, the home keeps running while a window moves (differs from decision 1 of the brief); the owner still has to confirm.
**Open:** Not looked at again in Safari since this round. The title of a page takes its new size in the first frame. The game starts a new round when the window changes size. Part 3 as before.

## 2027-01-01 · Claude Code · Small window: smooth on a large screen, home there from the start

**Asked:** the small window still felt laggy and glitchy, the home was black until the movement ended, it got worse with use, and the site felt slow.
**Did:**
- Cause: the home drew 120 times a second all the time. On a large 2x screen that alone kept the graphics chip about 67% busy, and a moving window had to share it.
- `galaxy/rest.ts`: the home holds still while a window moves, changes shape or is scrolled, and starts again gently. It draws every frame only while it is used, 60 a second after 2 s untouched, 30 a second beside a window the pointer is on (`GALAXY.pace`).
- The home gets ready behind a full page once the browser is idle (not on phones, no videos), so it is there from the first frame of the movement. The start-up screen still waits for the first real visit to the home.
- From full to window and back, the page is laid out once and only scaled, starting with its column as wide as it was. Laying it out again on every frame left a frame without content on a large screen.
- The blur at the bottom is hidden, not only see-through, during the movement.
**Checked:** `scripts/check.sh`: all passed. 30 unit tests pass. In a real Chrome window of 2304 x 1296 at 2x and 120 Hz, built site: drag, resize and scroll 180 of 180 frames on a project page; about page resize up to 4 late frames; full again 3 times with 0 missed; graphics chip with a window open 25% (was 71%), home alone 41% (was 67%). No blank frame in the recordings. Behaviour scripts for windows, keyboard, tablet, phone and reduced motion all ok.
**Decisions:** the home rests during movement again, as the brief says. Text is set anew in the first frame of the movement, so its size steps a little there.
**Open:** not checked in Safari. Part 3 of brief 029 waits for brief 028. Not pushed.

## 2027-01-01 · Claude Code · Small window: no grey bar, a home that keeps moving, a lighter About

**Asked:** make it as light as possible; the home seemed to stop while a window was moved; a blurred bar showed at the bottom of a window.
**Did:**
- The bar was the page's bottom blur, which appears with the section rail once a window is wide enough. Chrome loses the soft edges of masked backdrop blurs inside round corners. In a window it is a plain fade to the page colour now; a full page keeps the blur.
- The home no longer holds still during movement. It is drawn 30 times a second beside a window, also while that is dragged, resized, scrolled or changes shape (this replaces the hold of the entry before; `galaxy/rest.ts` is gone, `whenIdle` is in `src/lib`).
- About: its canvases are drawn 60 times a second instead of at the screen's rate, except the one somebody is at. The empty game board is drawn once and reused, the letters are drawn only when they moved, the sentence's canvas only while a word is on.
**Checked:** `scripts/check.sh`: all passed. 30 unit tests pass. All behaviour scripts ok. Real Chrome, 2304 x 1296 at 2x, 120 Hz, built site: drag 180 of 180 frames on a project page and on About, scroll 1 late frame in 360; resize even on a project page, 2 to 9 late frames (17 to 18 ms) of 180 on About. Graphics chip: About 69% before, 39 to 54% now; a full project page at rest 0%; window open about 20%. The bar was reproduced first and is gone in the same recording. About's tiles looked at: game, letters, sentence.
**Decisions:** the home stays alive while a window moves, as the owner asked; this changes decision 1 of brief 029.
**Open:** getting the home ready behind a page loads about 230 KB more on screens that have room for windows. Not checked in Safari. Not pushed.
## 2026-12-31 · orchestrator (Claude Code) · MR 028: Espacio Ideal told as an article
**Asked:** Owner, over four rounds on localhost: project pages that read like an article and feel "alive and interactive but with a purpose", each one unique, with the graphics of the Figma file as code. Last round:
no image reveals, Deep Dives back in their own chapters as the small button, more interactions in the text. Then: "Yes, keep going".
**Did:** New in `src/features/story/`: the shared parts (`Chapter`, `Telling`, `story.css`) and `espacio-ideal/`. `projects-page.tsx` shows a story for the projects in `STORIES`, so far only 2. Merged `main` with PR 24
and used `PageButton` throughout. Raised the text in the Process calendar from 13 to 15 px, with more room between the cards than the design. Brief: `docs/mrs/028-story-espacio-ideal.md`.
**Checked:** Headless Chrome on the built site, 340 to 1920 px: 24 phrases, pop-up, rail, Tab, touch, reduced motion, 60 frames a second. The other 13 projects are the same as on `main` at 390 and 1440 px.
Safari on an iPhone simulator (iOS 18.6): opening, phrases, pop-up, rail, playground.
**Decisions:** The rail's anchors sit on the chapter, not on its title: a sticky title moves, and jumping up landed at the end of the chapter. In Safari the rail kept its label over the text after a tap, so after a
touch it now lets go by itself. One phrase stirs now and then, only while on screen, to show that the underlined words react.
**Open:** Not pushed; the owner looks at the finished branch first. Not checked in Safari on a Mac, in Firefox or on a real phone. The old tester `font-playground.tsx` is no longer shown anywhere and can go if the owner agrees.

## 2026-12-31 · orchestrator (Claude Code) · MR 028: even text, no widows, a new opening
**Asked:** Owner: "ensure widows are not a thing", body text of one size that uses the full width, a page that is not heavy on the left, less room above the title, and an opening whose picture is not cut off.
**Did:** Two text sizes instead of six (`--read`, `--note` in `story.css`). The article runs to the right edge. `tie.ts` with tests: the last words of every text stay on one line. In Problem and Process the names stand
above their text, not beside it as in the design, because there they broke into single words. New `Opening.tsx`: title and categories in the chapters' left columns, the whole picture in the others.
**Checked:** Headless Chrome, nine widths from 340 to 1920 px: no widows on the page or in the pop-ups, no sideways scroll, all 24 phrases, rail, motion, reduced motion. The other 13 projects are the same as on `main`.
**Decisions:** `text-wrap: pretty` alone left widows and is not known everywhere, so the tail is tied in the text itself. The picture keeps its proportions: a wide crop would cut into the font window in it.
**Open:** Not pushed. The other project pages still have widows; each gets this with its own story.

## 2026-12-31 · orchestrator (Claude Code) · MR 028: smaller text, more room
**Asked:** Owner: "a bit more vertical space, feels too tight", the fonts "too large, at least on my laptop"; the size of the project details under the first picture "looks good".
**Did:** All text is 16 px (`--body`), with smaller titles. From 68rem the parts of a chapter stand side by side on the four columns of the details; between 52 and 68rem beside the title in one column; under that below it.
The three distances grew by about 30 percent at 1440 px (259, 121 and 63 px), and the Process calendar with them.
**Checked:** As in the entry above, also at 1100 px: no widows, no sideways scroll, all 24 phrases, rail, motion. `scripts/check.sh: all passed`.
**Decisions:** Columns, because 16 px over the full width is some 115 letters to a line. The chapter title no longer follows the reader on a laptop: the columns are too short for it.
**Open:** Not pushed; the owner looks first.

## 2026-12-31 · orchestrator (Claude Code) · MR 028: pushed for review
**Asked:** Owner: "Push it".
**Did:** `scripts/check.sh: all passed` on top of `edf80de`; pushed `main-site/story-espacio-ideal` and opened the pull request.
**Open:** The owner tries the preview on a phone and says when to merge. Then: remove `font-playground.tsx` if the owner agrees, and choose the next project.

## 2026-12-31 · orchestrator (Claude Code) · PR 25 merged: Espacio Ideal is live
**Asked:** Owner: "Merge it".
**Did:** Squash-merged PR 25 (`bca960a`) with its head unchanged since the owner's review and Vercel green.
**Checked:** On www.sagomade.com: `/`, `/about` and projects 1, 2, 3 and 14 answer 200; `/projects/2` shows the new opening, 7 chapters and 24 phrases, no broken picture, no sideways scroll.
**Open:** Not tried on a real phone, Safari on a Mac or Firefox. The owner chooses the next project. `src/components/ui/font-playground.tsx` is shown nowhere; remove it if the owner agrees. The page-fitting part of the windows work was waiting for this merge.
## 2026-12-31 · orchestrator (Claude Code) · MR 030: details of the Espacio Ideal story
**Asked:** Owner: remove the chapter sidebar on tablet and phone; make hovering the words "doable" and "intentional", with content that is "great and in style"; tighten the details of the page before the next project.
**Did:** (1) Chapter rail only from 1024 px and only with a mouse, on every project; phones got narrower margins back (20 px).
(2) `Telling.tsx`: a picture comes after 110 ms of rest and waits 160 ms before it leaves; it opens at the line the mouse is on; phrases fill the height of their line; Escape closes the picture first.
(3) `pictures.tsx`, `scenes.css`: 24 phrases, 24 different pictures (7 were used twice), in one card like those of the Research figure, each with a short line. Only words that name a movement still move.
(4) Project details on the four columns of the chapters, two columns on tablets; problems start at one height; "Tap" on touch screens; a stray full stop gone.
**Checked:** Chrome 340 to 1920 px: widows 0, no sideways scroll, 60 fps, reduced motion, keyboard, pop-ups, touch at 390, 820, 1180 and 1366 px. Other 13 projects as on `main`. iPhone Safari (simulator): text and two pictures, one with an SVG filter.
**Decisions:** Tablets are told apart by their touch screen, not their width: an iPad on its side is as wide as a laptop.
**Open:** Not pushed; the owner looks first. Not tested: a real phone or tablet, Safari on a Mac, Firefox.
## 2027-01-01 · Claude Code · Small windows: with the Espacio Ideal article, pull request

**Asked:** push brief 029's parts 1 and 2.
**Did:** merged `main` (the Espacio Ideal article) and made the article as smooth in a window as the other pages.
- `--window` and `--corner` are no longer handed down to the page inside (`@property`, not inherited). Every frame set the style of every element in the page again, 14 ms each time in the article.
- The article's own column is used for the size it starts with (`.story-chapter`).
- What is being read stays the same element until somebody scrolls. Where columns regroup, small and full again moved the page by a row.
**Checked:** `scripts/check.sh`: all passed. 32 unit tests pass. Article from full to window and back at 2304 x 1296, 2x, 120 Hz: 1 to 3 late frames, before about 22; once a single 142 ms pause. The place comes back exactly (2600 to 2600). Behaviour scripts ok; one line in them still names another paragraph in the article, because two lie side by side on the reading line there.
**Open:** part 3 of the brief (several windows with care, narrow widths, heights that measure the screen, Tab order) can start now that brief 028 is on `main`. Not checked in Safari.

## 2027-01-01 · orchestrator (Claude Code) · MR 030, second round: chapters with their proof, impact dashboard, glass edge
**Asked:** Owner: Vision, Research and Solution "feel empty", copy the overview and are hard to follow; Impact "a lot more performative, like a dashboard"; should the imagery be spread; the bottom blur with a "better reaction, glass-like".
**Did:** Merged `main` (PR 26). (1) `Vision.tsx`, `Insights.tsx`, `Alphabet.tsx` with `solution.css`: each of the three chapters has its own layout, and the words stand with what shows them.
(2) `Impact.tsx`, `measures.ts`: before and after. 26 letters, 636 lines, the finest line at any size (0.75 percent of the height), and on average 73 percent different from Arial.
(3) Photos: the poster after Process, signage and letterhead in Solution.
(4) `glass-edge.tsx` replaces `progressive-blur.tsx`: three soft blurs, an SVG displacement map that curls the page at the rim (Chrome only; elsewhere the blur and the light), more bend with the speed of scrolling, a light that follows the mouse.
(5) `Letter.tsx` lays four lines at a time: 662 animations at once dropped frames when the alphabet and the specimen were both on screen.
**Checked:** Chrome 340 to 1920 px: widows 0, no sideways scroll; 60 fps with at most one or two late frames (33 ms); reduced motion, keyboard, touch, phrases; in a small window; the other 13 projects load with text and images, no errors, glass looked at on project 3 only. iPhone Safari (simulator): Vision, Research, Impact.
**Decisions:** Likeness = shared area over the area of both, letters set to one height on one middle, Arial from macOS. The catalogue and website photos are not shown as uses of the typeface: it is not visible in them. Their results (33 to 46 percent) belong to those projects and are not claimed here.
**Open:** Not pushed; the owner looks first. Not tested: the glass in Safari on a Mac and in Firefox, a real phone or tablet.

## 2027-01-01 · orchestrator (Claude Code) · MR 030, third round: dark panel, closed drawing, playground on one screen, even spacing
**Asked:** Owner: "Its own typeface" dark; "tighten those lines and complete the shapes of the drawing"; the font playground "is too large, you have to scroll to use it"; the photos at the bottom better aligned; spacing between sections "feels somewhat uneven".
**Did:** (1) `Vision.tsx`: dark panel, white letters. (2) `Insights.tsx`: the drawing is traced anew from shared corners, so that every line ends on another; window, bench, shelf, desk and drawers are closed, and what stands behind is left out.
(3) `Specimen.tsx`: from 60rem the controls stand beside the sheet, below that under it; its height follows the screen. Line weight and lines drawn are set on the pad only, which now also takes the arrow keys. "On paper" turns the sheet only.
(4) Photos in stories did not fill their frames: `img { height: auto }` in `index.css` is unlayered and beats Tailwind's `h-full`. That left some 120 px of nothing under them, which was the uneven spacing and the crooked photos. Fixed in `story.css`.
(5) The calendar in Process ends with its last card and starts closer to its months.
**Checked:** Distances at 1440 px: 259 before every chapter, 121 between parts, 63 under titles. Playground fits from 360 x 640 to 2304 x 1180. Styles, pad, arrow keys, typing, paper, reset. Chrome 340 to 1920 px: widows 0, no sideways scroll, 60 fps. iPhone Safari (simulator): the playground fits with the toolbar open, and the pad follows a finger. `scripts/check.sh: all passed`.
**Open:** Not pushed; the owner looks first. Not tested: a real phone or tablet, Safari on a Mac, Firefox. In a small window the playground still measures the screen and not the window (the last part of brief 029 is about such heights).
## 2027-01-01 · builder (Claude Code) · MR 029, part 3: several windows, narrow pages, keyboard, Safari
**Asked:** Owner: "Start the last part" (part 3 of `docs/mrs/029-small-windows.md`).
**Did:** branch `main-site/windows-together` from `299065e`.
- **Safari:** windows had no title bar there, also on the live site. `--window` reached the title bar through `inherit`, and Safari does not see a registered property change that way. `use-window-frame.ts` now sets it on each part that needs it.
- **Keys:** with a window in front, arrow keys moved the home instead of scrolling the window. Keys now belong to the page that has the focus. The About game only takes keys when About is in front.
- **Buttons of a window further back** act on that window. Before, a quick press on its close button closed the one in front. Closing or minimising it does not bring it to the front; the address stays (history entry replaced).
- **Places:** what is read is noted before anything renders on a browser resize (`onResized`); before, windows lost their place when the browser went under 768 px and back.
- **A new window** takes the first of five spots where none lies yet (`firstRect`), so never on top of another.
- **Narrow pages:** About's margins follow the window; the article's first picture and the font tester follow the window's height (`cqh`, with the window as size container; on a full page it is the screen's). Contact no longer has an empty 64 px to scroll.
- **Tab:** from the dock to the window in front, then on; the home is one step back from there.
**Checked:** `scripts/check.sh`: all passed; 34 unit tests. Chrome: five windows (stacking, back, forward, putting away), three windows from 1920 to 700 px and back (sizes and places exact), a full page in front (0 drawings and 0 videos behind), all 14 projects, About and contact at 940, 600 and 360 px (no sideways scroll, nothing cut). Three windows at 2304 x 1296, 2x, 120 Hz: dragging, resizing and scrolling with at most 1 late frame in 180. First-load script +0.4 KB compressed. Safari on an iPad simulator, both ways up: shrink, drag, resize, scroll, two windows, close the one behind, full again.
**Decisions:** Tab does not visit a window that comes earlier in the page than the one in front; those are reached with Shift and Tab, or from the dock.
**Open:** the owner tries it on localhost; nothing pushed. Not checked: Safari on a Mac, and Lighthouse. The Toolbox line in About loses a few pixels of its second line at 360 px, on phones too.

## 2026-12-28 · builder (Claude Code) · Windows, dock and launcher prototype (local only)
**Asked:** Build section 1 of `docs/plans/experience-redesign.md` as a local prototype at `/lab/windows`: pages as windows, Cmd/Ctrl + K launcher, dock that settles into the corners, two idle variants. New files only, commit locally, no push, no PR.
**Did:** Added `src/features/windows/` and one lazy, dev-only route in `src/App.tsx`. Existing pages, grid and navigation unchanged. Notes, assumptions, owner questions and what the real build must change: `src/features/windows/NOTES.md`.
`scripts/check.sh` -> lint clean, build ok, privacy clean (283 files), "all passed (no tests exist)".
Browser (dev server), 1440x900 and 375x812: open, drag, resize, minimise and restore with scroll position, full screen, launcher, both variants, up to 15 windows, keyboard only, phone sheets. Reduced motion checked by faking the media query. `/` and `/projects/3` still work with today's navigation.
**Decisions:** The route exists only on the dev server, so a later merge would not expose it; the build still emits an unused `WindowsLab` chunk. The prototype swaps React Router's internal navigation context so the unchanged grid cards open windows; this must not ship.
**Open:** Owner picks variant A or B and answers the questions in the notes. Not tested on a real phone; performance not measured. The plan file is not on this branch (it is in `8783af3`).

## 2026-12-28 · builder (Claude Code) · Windows prototype brought up to PR 10
**Asked:** Merge main (PR 10) into the prototype branch and re-check it against the plan. Still local only.
**Did:** `git merge origin/main`, no conflicts. The plan file matches the version the prototype was built from. The prototype now uses `sago-logo-96.webp`.
`scripts/check.sh` -> "all passed (no tests exist)", privacy clean (541 files). Browser at 1440x900 and 375x812: open, minimise, restore to the same scroll position, no sideways overflow, 0 console errors.
**Decisions:** Left `image.tsx` alone and recorded the finding in `src/features/windows/NOTES.md`: image `sizes` follow the screen, so on a 2x display a 746 px image in a window loads the 3125 px file where the 1600 px copy would do.
**Open:** Same as the prototype entry above; the plan file is now on this branch.

## 2026-12-29 · builder (Claude Code) · Windows prototype, second round after owner feedback
**Asked:** Owner: drop the old button style; pages open full; no gap at the bar, which should blend into any page; consistent icon and button sizes and spacing; project images not cut off by circles; the Centre / Corners switch does not work. Local only.
**Did:** Pages open over the whole screen and fade out under a bar without a background; window buttons moved into the bar. One button style (40 px, 10 px radius, no outlines), also applied to the pages' own buttons, only inside the prototype. Project images are now transparent cutouts (`src/features/windows/make-thumbs.mjs`).
The switch had no visible effect below about 1000 px because "Centre" spanned a fixed 960 px; it now measures the logo and dock. Fixed a stale screen width when the browser is resized while loading.
`scripts/check.sh` -> "all passed (no tests exist)". Browser at 1440, 1068 and 375 px: open, shrink, drag, minimise, restore, close, Esc, launcher, both variants; 0 console errors.
**Decisions:** The new button style is a proposal; the owner said only what to drop. Live pages are untouched. The phone pull-down gesture was removed with the title bar.
**Open:** Questions in `src/features/windows/NOTES.md`. Not tested on a real phone; reduced motion not retested this round; performance not measured.

## 2026-12-29 · builder (Claude Code) · Windows prototype, third round: screen and control panel
**Asked:** Owner likes the interaction. Wants the logo and dock to feel like a container: a subtle line so the content reads as a TV and the bar as its control panel; hovers more in brand; search in the corner instead of About; a polished logo with options for a small hover. Local only.
**Did:** One animated line frames the content and folds around the logo and dock (`screen-path.ts`). Search is last, in the corner. Button hovers close like the logo's stripes; tooltips use the grid's readout style. Logo redrawn as a vector for small sizes with four hover options on the lab switch: Swap, Turn, Signal, Levels.
`scripts/check.sh` -> "all passed (no tests exist)". Browser at 1440 and 375 px: both bar variants, window mode, launcher, keyboard, faked reduced motion for the bar; all four logo effects checked frame by frame.
**Decisions:** The small logo has 8 stripes per letter instead of 21 so they stay sharp; the original file is untouched. The live site is unchanged.
**Open:** Owner picks the bar variant and the logo hover. Not tested on a real phone; performance not measured.

## 2026-12-29 · builder (Claude Code) · Windows prototype: Swap chosen as the logo hover
**Asked:** Owner picked Swap from the four logo hovers.
**Did:** Swap is now the logo's only hover; Turn, Signal, Levels and their switch are removed. The Centre/Corners switch stays.
`scripts/check.sh` -> "all passed (no tests exist)". Browser at about 1068 px: hover in and out, and both bar variants.
**Decisions:** Logo hover is Swap (owner). The dropped options can be found in commit `2764b65`.
**Open:** Centre or Corners. Not tested on a real phone; performance not measured.

## 2026-12-29 · builder (Claude Code) · Windows prototype: Corners chosen for the bar
**Asked:** Owner picked Corners over Centre.
**Did:** The logo and dock always grow in their own corners. Centre, the switch and the code only they needed are removed. Fixed keyboard focus after closing a page: it goes to Search again (it broke when Search moved to the end of the dock).
`scripts/check.sh` -> "all passed (no tests exist)". Browser at 1440, about 1068 and 375 px: in use and at rest, window mode, minimise and close, focus after each.
**Decisions:** Bar behaviour is Corners (owner). Centre can be found in commit `8013a60`.
**Open:** The questions left in `src/features/windows/NOTES.md`. Not tested on a real phone; performance not measured.

## 2026-12-29 · builder (Claude Code) · Plan for building the windows into the site
**Asked:** Owner asked for the plan after settling the prototype's design.
**Did:** Wrote `docs/plans/windows-build.md`: five steps, one address rule, limits, six decisions. Checked against the code, PR 11 and the local plan branch.
Measured in the prototype: 42 home videos keep playing behind a full page; Page Down does nothing after a page opens, and works once the scroll area has focus; 18 KB script and 3 KB styles compressed (development build).
**Decisions:** None made; the plan is a proposal. The prototype was not changed.
**Open:** Owner approves the plan and its six decisions. `main-site/redesign-plan` (local) has a newer `experience-redesign.md`; that file was left alone here.

## 2026-12-29 · builder (Claude Code) · Windows plan approved, brief for step 1 written
**Asked:** Owner approved `docs/plans/windows-build.md` with all six recommendations.
**Did:** Recorded the approval and decisions in the plan. Wrote `docs/mrs/017-pages-any-container.md`. Measured today's page widths at seven sizes for it.
Two corrections found while checking: the page width comes from the `#root` rule in `App.css`, so that rule moves into the pages; the grid's "tab is hidden" path empties the grid, so it cannot be used to pause the home.
**Decisions (owner):** no pixel wipe; back to the home minimises; small logo with 8 stripes; reading keys do not wake the bar; dock shows open pages only; new button style on the whole site.
**Open:** PR 11 is still open and comes first. Step 1 has not been started.

## 2026-12-29 · builder (Claude Code) · PR 11 merged
**Asked:** Owner: "Merge PR 11".
**Did:** Read the full diff. By script: every image field in all 14 projects points to the same file as before, no listed file is missing. `scripts/check.sh` passed on a clean copy.
The lockfile adds `@isaacs/nonrecursive-glob-match`: development only, needed by `minimatch`, same author, checksum matches the registry.
Squash-merged as `c7314af`; Vercel deployed it. Live, projects 1, 2, 3, 7, 8 at 375 and 1280 px: no broken images, Impact pop-ups show the Impact text; the 404 page has no image.
Merged `main` into `claude/relaxed-mclean-dbd9d4` (local).
**Decisions:** Branch `main-site/content-cleanup` was left on GitHub.
**Open:** `docs/mrs/017-pages-any-container.md` can start. Found live, not from PR 11: `/projects/2` is 258 px too wide at 375 px (the type tester).

## 2026-12-29 · builder (Claude Code) · Windows prototype: a dock, not a window
**Asked:** Owner: lines more subtle, maybe thinner, "so it feels truly like a dock, not a big window at the bottom and then nav separated"; smooth transition when hovered.
**Did:** Removed the outline around the screen; pages fill it. Only a 0.5 px hairline remains, curving around the logo and dock into the screen's edges, faint at rest and brighter in use. Growing takes 0.6 s and shrinking 0.9 s, without a bounce; button hovers are slower too.
Browser at 1440 and 375 px, console clean. Prototype only.
**Decisions:** This replaces the "TV" outline of the third round.
**Open:** Owner has not judged it yet.

## 2026-12-29 · builder (Claude Code) · Windows prototype: even spacing in the dock
**Asked:** Owner: the space around "About" and the search button is tighter toward the container's left border; space it evenly, keep the hover.
**Did:** The dock kept 10 px to the screen's edge but 5 px to its own border, and the logo the same in reverse. Both now use one value on both sides, equal to the space above and
below: 8 px in use, 6 px at rest (4 px on phones). Measured at 1440 px: left 8.3, around the divider 8 and 8, right 8, top 8. 375 px and an open page checked, console clean.
**Open:** Prototype only; step 2 of the build takes these values.

## 2026-12-29 · builder (Claude Code) · MR 017 merged (PR 13)
**Asked:** Owner: "Merge step 1 first" (before the sidebar's PR 12).
**Did:** Vercel green, `main` unchanged, squash-merged at the checked commit `c769116` -> `b1c2718`. Live site after the deploy, headless Chrome at 375, 820 and 1440 px: home, projects 1, 2
and 13, About, Contact and an unknown address have the widths in the brief, 0 broken images, 0 errors. Home videos play; the rail reaches its last section.
**Open:** PR 12 now needs `main` merged in; notes on the conflict are in the shared session notes. This prototype branch does not have `main` merged in: its page patches in
`windows.css` were written for the old page layout, so that is part of step 2 or 4. Safari, Firefox and a real phone still not checked.

## 2026-12-29 · builder (Claude Code) · Brief for step 2: logo, dock and search
**Asked:** Owner: "Write step 2's brief".
**Did:** Wrote `docs/mrs/018-logo-dock-search.md`. Checked on the live site first: jumping from a scrolled project straight to another opens the second one about 3,800 px down.
Search would make that common, so the fix is in the brief.
**Decisions:** Proposed, not approved: one tap instead of two on phones, and Contact listed in search.
**Open:** Owner approves or changes the brief. Nothing built or pushed.

## 2026-12-29 · builder (Claude Code) · MR 018 merged (PR 16)
**Asked:** Owner: "Push and merge".
**Did:** Vercel green, no conflicts, squash-merged at the checked commit `120924c` -> `b152248`; `main` is identical to the tested branch. The branch's own log entries (build, line
removed, smaller resting logo) are in `main`. Live site after the deploy, headless Chrome at 1440 and 375 px: resting size, About, search, opening a project from search and one tap on a
phone work, 0 errors.
**Open:** Step 4 takes the dock from `src/features/shell/` in `main`, not from this prototype, which still draws the line and the larger resting logo. Safari on a Mac, Firefox and a real
phone still not checked. `public/sago-logo-96.webp` and its `vercel.json` rule are unused.

## 2026-12-30 · builder (Claude Code) · PR 19 merged: larger resting dock
**Asked:** Owner: look at the work of the session above and merge PR 19 when it fits.
**Did:** Squash-merged PR 19 as `48dd9f6`, at the commit that was tested. PR 20 (project loading screen) was left open; the owner decides on it in its own session.
**Checked:** PR 19 alone and PRs 19 and 20 combined: the dock behaviour checks pass on both, same dock sizes. The live site serves the tested build; dock, search and one tap on a phone size work, no errors.
**Open:** PR 20 now conflicts on GitHub, only in `docs/LOG.md`. Merging `main` into its branch locally resolves it (union driver). Not checked in Safari, Firefox or on a real phone.

## 2026-12-30 · builder (Claude Code) · Brief 024: pages open over the home
**Asked:** Owner: "Windows first", so step 4 of the windows plan comes before step 3.
**Did:** Wrote `docs/mrs/024-pages-over-home.md` and noted the new order in the plan. Nothing built.
**Decisions:** Pages keep scrolling the document instead of a container inside the shell, because the new home is fixed to the screen; this removes the plan's main phone risk.
Found while reading the home's code: it accepts only one opening per visit (`GalaxyEngine.opening`) and zooms out on every address change; both must change once it stays alive.
**Open:** The owner approves the brief and its two decisions (terminal on the growing page; open pages in search on phones). PR 20 has to be merged first.

## 2026-12-30 · builder (Claude Code) · MR 024 merged: pages open over the home
**Asked:** Owner: "Push it", then "Merge when green".
**Did:** Pushed `main-site/pages-over-home`, opened PR 23, waited for Vercel and squash-merged it (`6add5c8`). `main` is identical to the tested commit.
**Checked:** Live site: both addresses serve the tested build. A project opened by click, minimised, brought back at its scroll place, Back, close and logo work; a shared project link at 375 px loads no 3D code
and closes to the home; unknown addresses answer 404. No page errors.
**Open:** Not checked in Safari on a Mac, in Firefox or on a real phone. Plan steps 3 (one button style) and 5 (small windows) are left. `/lab/windows` stays on the local prototype branch until step 5.

## 2026-12-31 · Claude Code (builder session) · Button hover options at /lab/buttons
**Asked:** The owner likes the retro feel of the buttons but finds the stripe hover odd to look at; wants a couple of options that take the retro style further.
**Did:** New dev-only page `/lab/buttons` (`src/features/buttons-lab/`, one lazy route in `src/App.tsx`): racing stripes, echo, pixels, and the current hover to compare. Slow motion and "Play all" on the page.
**Checked:** `tsc -b` and eslint clean; 40 buttons react to the pointer and return; no sideways scroll at 375 px; reduced motion changes the fill at once; no console errors. Chrome only.
**Decisions:** A fourth idea (bands rising from the bottom) was dropped: halfway through it cut the words into slices, the same problem as the current hover.
**Open:** The owner picks a direction; then brief 027 on `main-site/button-style` gets the chosen hover. Local commits only, nothing pushed.

## 2026-12-31 · builder (Claude Code) · MR 027 merged: one button style
**Asked:** Owner: "Push it", then "Merge when green".
**Did:** Pushed `main-site/button-style`, opened PR 24, and squash-merged it once both Vercel checks passed (`edf80de`). `main` is identical to the tested commit.
**Checked:** Live site: hover, pop-up, Escape, the tester and the download work on the desktop; at 375 and 320 px the tester no longer overlaps and a tap opens the pop-up. Unknown addresses answer 404. No page errors. One phone check
right after the release found no buttons after 6 seconds; three more loads were ready in about 2 seconds. Cause not found.
**Open:** Not checked in Safari, Firefox or on a real phone. Plan step 5 (small windows) is left; `/lab/windows` and `/lab/buttons` stay on the local prototype branch until then.

## 2027-01-01 · builder (Claude Code) · MR 029, parts 1 and 2 merged: small windows
**Asked:** Owner: "Push it", then "Merge when green".
**Did:** Pushed `main-site/small-windows`, opened PR 26, and squash-merged it once Vercel's check passed (`299065e`). `main` is identical to the tested commit.
**Checked:** Live site, desktop: Espacio Ideal, a project page and About shrink to a window and fill the screen again, with the home behind them. Phone size: pages stay full, no middle button, the home is not loaded in advance. No page errors. Chrome only.
**Open:** Part 3 of brief 029 (several windows with care, narrow widths, heights that measure the screen, Tab order). Safari not checked. `/lab/windows` and `/lab/buttons` stay on the local prototype branch until the owner says so.

## 2027-01-01 · builder (Claude Code) · MR 029, part 3 merged: windows plan finished
**Asked:** Owner: "Push it", then "Merge when green".
**Did:** Pushed `main-site/windows-together`, opened PR 27, and squash-merged it once Vercel's check passed (`f7caa52`). `main` is identical to the tested commit.
**Checked:** Live site, Chrome: five windows, buttons of a window further back, back and forward, Tab and arrow keys, phone size. No page errors. Safari on an iPad simulator: the window has its title bar.
**Open:** All five steps of `docs/plans/windows-build.md` are live; the plan does not say so yet for step 5. Safari on a Mac not checked. `/lab/windows` and `/lab/buttons` stay on the local prototype branch until the owner says so.

## 2027-01-01 · builder (Claude Code) · Window and button prototypes deleted
**Asked:** Owner: "Delete prototypes".
**Did:** On the local prototype branch only: removed `src/features/windows/`, `src/features/buttons-lab/` and the routes `/lab/windows` and `/lab/buttons`. `src/App.tsx` is back to what it was before them. They were never on `main` or GitHub.
**Decisions:** Removed in a commit, so the last version can be read at `6d916b5` for as long as this branch exists. The log, briefs and plan stay.
**Open:** The local branch `claude/button-style-sample` (button samples on the real pages) was not part of the request and is still there. `docs/plans/windows-build.md` still names the prototype.

## 2027-01-01 · builder (Claude Code) · Windows log entries added to main, plan marked done
**Asked:** Owner: "Push the log".
**Did:** Added the 22 entries above this one, from "Windows, dock and launcher prototype" (2026-12-28) to "Window and button prototypes deleted" (2027-01-01). They were only on the owner's computer, so they stand here out of date order.
`docs/plans/windows-build.md` now says that step 5 and the whole plan are done and that the prototype is deleted. No code changed.
**Open:** The log is well past 400 lines; older entries should move to `docs/log-archive/`. Small windows are not checked in Safari on a Mac.

## 2027-01-01 · orchestrator (Claude Code) · MR 030: pushed for review
**Asked:** Owner: "Push it".
**Did:** Merged `main` (`d617a6b`, PR 27). Two conflicts, in `Telling.tsx` and `telling.css`: kept the picture cards of this branch and the rule from PR 27 that a picture stays inside its window. The playground now measures `cqh`, so it fits a small window too (543 of 632 px), which the entry above still lists as open.
**Checked:** `scripts/check.sh: all passed`, 34 tests. Playground at 11 screen sizes and in a window; phrases, widows and page widths again.
**Open:** The owner tries the preview and says when to merge.

## 2027-01-01 · orchestrator (Claude Code) · PR 28 merged: MR 030 is live, handoff for the next story
**Asked:** Owner: "Merge it, we can archive any sessions we're done with, run handoff though for context, let's continue with next project".
**Did:** Squash-merged PR 28 as `f58b69e` after Vercel's check passed. Archived four finished sessions of this project (Safari video fix, MR 009, windows, galaxy home). The "Website fonts" session stays open: its commit on `main-site/dedupe-adobe-fonts` waits for the owner. Rewrote `docs/handoff/next.md`, which was still from 2026-12-18. Added the log entries that were only on `main-site/redesign-plan`.
**Checked:** Live site in Chrome: `/`, `/about`, `/projects/1` and `/projects/2` answer 200; the playground fits at 11 screen sizes; the other 13 projects load with no page errors, missing images or sideways scroll; hover pictures open and close.
**Found for the next story (Consultation notice, project 1):** the Figma frame for its research (`369:314`) holds five empty boxes. In the picture of the four versions (`weston-notice-4`) the white text on the green version measures 2.61 to 1; WCAG AA asks 4.5 for text this small. The article says "100% AODA compliance", so the owner has to decide how to tell it.
**Decisions:** Next story is Consultation notice: recommended to the owner, who answered "let's continue with next project".
**Open:** A real phone, Safari on a Mac and Firefox are untested. This log is far past 400 lines; move older entries to `docs/log-archive/` in the next cleanup. `docs/plans/experience-redesign.md` has newer text on `main-site/redesign-plan`; take it into the next pull request.
