#!/usr/bin/env bash
# The project's full check. Every MR brief runs this and pastes the final lines into the PR.
# Node runs the TypeScript tests as they are (22.18 or newer).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
echo "== lint";    npm run lint
echo "== tests";   node --test --test-reporter=tap "src/**/*.test.ts" | grep -E "^(not ok|# (tests|pass|fail))"
echo "== build (tsc -b && vite build)"; npm run build
echo "== privacy"; python3 scripts/privacy_check.py --all
echo "check.sh: all passed"
