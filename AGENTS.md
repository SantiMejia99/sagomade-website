# Instructions for AI agents: sagomade-website

Personal portfolio site (public repo, deployed on Vercel). React 19, TypeScript, Vite 6, Tailwind 4, React Router.
Single lane: everything lives in the root app (`src/`), no CMS/web split.

Read this file and `docs/handoff/next.md` before any task. Do not read the whole `docs/LOG.md`;
read its last 3 entries unless the handoff says otherwise.

## Roles
| Role | Tool | Does | Does not |
|---|---|---|---|
| Orchestrator | Claude Code | Plans each MR, writes the brief (`docs/mrs/`), reviews the diff, runs `scripts/check.sh`, merges when told, logs, hands off | Build anything bigger than a one-file fix |
| Builder | Cursor agent, or the `implementer` agent (`.claude/agents/`, when present) | Builds one MR from its brief on its own branch; opens the PR and stops | Merge, widen scope, change the brief, make design decisions |

Starter prompts: `docs/agents/`.

## One MR at a time
1. `/start` pulls, reads the handoff, then writes `docs/mrs/NNN-topic.md` (goal, scope, acceptance criteria, commands, privacy notes).
2. The Builder works that brief on branch `main-site/<topic>` and opens a PR.
3. `/end` reviews the whole diff against the brief, runs `scripts/check.sh`, merges when green and told to, logs,
   writes `docs/handoff/next.md` and names the model and effort for the next session.
4. Close the session; start the next one with `/start`.

One MR per orchestrator session, then close it.

## The log is mandatory
At the end of every task, append an entry to the end of `docs/LOG.md` using the template at its top.
Never rewrite or delete earlier entries; correct by adding a new one. Entries must let an agent that
never saw your chat continue: what was asked, what you did, commands with trimmed key output,
decisions and why, what is open. Past ~400 lines, move older entries to `docs/log-archive/YYYY-MM.md`.
`docs/LOG.md` merges with the union driver (`.gitattributes`), so both sides' entries survive.

## Handoff
`docs/handoff/next.md` is overwritten at the end of each session. Facts only.

## How code reaches main
- Branch per MR, named `main-site/<topic>`. Run `scripts/check.sh` before opening the PR and paste its final lines in.
- Squash-merge once the check is green and the diff has been read in full. Never merge without the owner saying so.
- Docs-only changes to `docs/LOG.md`, `docs/handoff/` and `docs/mrs/` may go straight to main.
- Never force-push main. Never bypass hooks (`--no-verify`); if a guard blocks you, say why instead of working around it.
- Once per clone: `scripts/install_hooks.sh` (enables the privacy pre-commit hook).

## Privacy: this repo is public
Never put in code, docs, the log, handoffs, commits or PRs: personal emails or phone numbers, `.env` files,
API keys or tokens, customer or client data. The site's own public contact details may appear in the site source;
they are listed in `scripts/privacy_allow.txt`. In logs and handoffs report counts and key names only.
`scripts/privacy_check.py` (pre-commit hook and part of `scripts/check.sh`) enforces this.

## Ground rules
- Do not add third-party files (skills, plugins, configs) to the repo without asking.
- Design changes: describe and get approval before changing; the owner makes design decisions.
- When something needs the owner (a decision, a credential, a missing fact), stop and ask; never guess.
- Record hard-to-reverse decisions in `docs/adr/` (one short file each).

## Commands
```bash
npm run dev            # Vite dev server
npm run lint           # eslint
npm run build          # tsc -b (type-check) && vite build
scripts/check.sh       # lint + build + privacy scan. There are NO automated tests in this repo.
python3 scripts/privacy_check.py --all
./optimize-images.sh           # media helper (repo root), not part of the check
```
