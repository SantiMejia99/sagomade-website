#!/usr/bin/env python3
"""Keep personal data and secrets out of git (public portfolio repo).

Flags, in staged (default) or tracked (--all) files:
  * personal email addresses (anything not allow-listed),
  * phone numbers written with separators (dashes, dots, spaces or brackets),
  * API-key / token / private-key patterns,
  * .env files (except *.example) and key files by path.

The site's public contact details are allowed: list them, one per line, in
scripts/privacy_allow.txt (an address, or a bare domain). A line containing
"privacy-check: ignore" is skipped. Matches are printed masked.
Exit status: 0 clean, 1 findings. Stdlib only.
"""
from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAX_BYTES = 2 * 1024 * 1024
IGNORE_MARKER = "privacy-check: ignore"
SKIP_NAMES = {"package-lock.json"}
DEFAULT_ALLOWED_DOMAINS = ("example.com", "example.org", "example.net", "anthropic.com", "users.noreply.github.com")

EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})")
# Separators are required, so long digit runs in SVG paths or ids do not match.
PHONE_RE = re.compile(r"(?<![\w.])(?:\+\d{1,3}[ .-])?(?:\(\d{3}\)\s?|\d{3}[ .-])\d{3}[ .-]\d{4}(?![\w.])")
SECRET_RES = [
    ("secret-key", re.compile(r"\b(?:sk|pk|rk)[-_](?:live|test)?[-_]?[A-Za-z0-9]{20,}\b")),
    ("aws-key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("github-token", re.compile(r"\bgh[pousr]_[A-Za-z0-9]{30,}\b")),
    ("slack-token", re.compile(r"\bxox[abprs]-[A-Za-z0-9-]{10,}\b")),
    ("private-key", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("assigned-secret", re.compile(r"(?i)\b(?:api[_-]?key|secret|token|password)\b\s*[:=]\s*['\"][A-Za-z0-9_\-/+=]{20,}['\"]")),
]


def mask(s: str) -> str:
    return "*" * len(s) if len(s) <= 4 else s[:2] + "*" * (len(s) - 4) + s[-2:]


def git(*args: str) -> bytes:
    res = subprocess.run(["git", "-C", str(ROOT), *args], stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    if res.returncode != 0:
        sys.exit(f"git {' '.join(args)} failed: {res.stderr.decode(errors='replace').strip()}")
    return res.stdout


def load_allow() -> tuple[set[str], set[str]]:
    emails: set[str] = set()
    domains = set(DEFAULT_ALLOWED_DOMAINS)
    f = ROOT / "scripts" / "privacy_allow.txt"
    if f.is_file():
        for raw in f.read_text(encoding="utf-8").splitlines():
            line = raw.strip().lower()
            if not line or line.startswith("#"):
                continue
            (emails if "@" in line else domains).add(line.lstrip("@"))
    return emails, domains


def path_violation(path: str) -> str | None:
    name = path.rsplit("/", 1)[-1].lower()
    if (name == ".env" or name.startswith(".env.")) and not name.endswith(".example"):
        return ".env file must never be committed"
    if name.endswith((".pem", ".key", ".p12")):
        return "key file must never be committed"
    return None


def scan(text: str, emails: set[str], domains: set[str]) -> list[tuple[int, str, str]]:
    out: list[tuple[int, str, str]] = []
    for n, line in enumerate(text.splitlines(), 1):
        if IGNORE_MARKER in line:
            continue
        for m in EMAIL_RE.finditer(line):
            dom = m.group(1).lower()
            if m.group(0).lower() in emails or any(dom == d or dom.endswith("." + d) for d in domains):
                continue
            out.append((n, "email", mask(m.group(0))))
        for m in PHONE_RE.finditer(line):
            out.append((n, "phone", mask(m.group(0))))
        for label, rx in SECRET_RES:
            for m in rx.finditer(line):
                out.append((n, label, mask(m.group(0))))
    return out


def main() -> int:
    mode = "--all" if "--all" in sys.argv[1:] else "--staged"
    if mode == "--all":
        paths = [p for p in git("ls-files", "-z").decode().split("\0") if p]
    else:
        paths = [p for p in git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z").decode().split("\0") if p]
    emails, domains = load_allow()
    bad = 0
    for p in paths:
        why = path_violation(p)
        if why:
            print(f"✖ {p}: {why}")
            bad += 1
            continue
        if p.rsplit("/", 1)[-1] in SKIP_NAMES:
            continue
        data = (ROOT / p).read_bytes() if mode == "--all" else git("show", f":{p}")
        if len(data) > MAX_BYTES or b"\0" in data[:8192]:
            continue
        for n, kind, masked in scan(data.decode("utf-8", errors="replace"), emails, domains):
            print(f"✖ {p}:{n}: {kind} {masked}")
            bad += 1
    if bad:
        print(f"privacy check: {bad} finding(s). Remove them, or for a public contact detail add it to scripts/privacy_allow.txt.")
        return 1
    print(f"privacy check: clean ({len(paths)} files, {mode[2:]})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
