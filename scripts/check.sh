#!/usr/bin/env bash
# The project's full check. Every MR brief runs this and pastes the final lines into the PR.
# There are no automated tests in this repo; lint, the type-checking build and the privacy scan are the gate.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
echo "== lint";    npm run lint
echo "== build (tsc -b && vite build)"; npm run build
echo "== privacy"; python3 scripts/privacy_check.py --all
echo "check.sh: all passed (no tests exist)"
