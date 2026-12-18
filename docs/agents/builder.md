# Starter prompt: Builder (Cursor agent or the implementer agent)

Open the repo and paste, filling in the brief's number and topic:

```
Work on docs/mrs/NNN-topic.md. Read AGENTS.md first. Create branch main-site/<topic> from main. Build exactly
what the brief says, nothing outside its scope; do not make design decisions, ask. Run scripts/check.sh and
the other commands the brief lists and paste their final lines into the pull request description. Open the
pull request against main and stop; do not merge. If the brief is wrong or missing something, stop and say
what instead of guessing. No personal emails or phones, env files or keys in code, commits or the PR.
```

The brief and `AGENTS.md` are the contract, whatever the interface.
