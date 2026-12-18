#!/usr/bin/env bash
# Point git at the repo's .githooks/ directory (privacy pre-commit check).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
git config core.hooksPath .githooks
chmod +x .githooks/* scripts/*.sh scripts/privacy_check.py
echo "Installed: core.hooksPath=.githooks in $ROOT (hooks: $(ls .githooks | tr '\n' ' '))"
