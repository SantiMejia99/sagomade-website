#!/usr/bin/env python3
"""Write smaller copies of the project images, and the manifest the Image component reads.

For every public/projects/**/*.webp wider than 800 or 1600 px, writes <name>-800.webp and
<name>-1600.webp next to it, unless the copy would save less than 15%. Then rewrites
src/data/imageManifest.json with each original's size and the copies it has.

Originals are never changed and nothing is deleted. Copies newer than their original are
kept as they are, so a second run changes nothing. Run it after adding or replacing a
project image, and commit the results. Needs `cwebp` (brew install webp); otherwise stdlib only.
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
MANIFEST = ROOT / "src" / "data" / "imageManifest.json"
WIDTHS = (800, 1600)
MAX_RATIO = 0.85  # a copy must be at least 15% smaller than its original
WORKERS = 5
# ICC is kept because some originals are Display P3; without the profile their colors would shift.
CWEBP_ARGS = ["-quiet", "-q", "88", "-m", "6", "-sharp_yuv", "-metadata", "icc"]


def webp_size(path: Path) -> tuple[int, int]:
    """Width and height from the WebP header (lossy, lossless or extended)."""
    with path.open("rb") as f:
        head = f.read(30)
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        chunk = head[12:16]
        if chunk == b"VP8X":
            return int.from_bytes(head[24:27], "little") + 1, int.from_bytes(head[27:30], "little") + 1
        if chunk == b"VP8L":
            bits = int.from_bytes(head[21:25], "little")
            return (bits & 0x3FFF) + 1, (bits >> 14 & 0x3FFF) + 1
        if chunk == b"VP8 ":
            return int.from_bytes(head[26:28], "little") & 0x3FFF, int.from_bytes(head[28:30], "little") & 0x3FFF
    raise ValueError(f"not a readable WebP file: {path}")


def is_variant(path: Path) -> bool:
    match = re.fullmatch(r"(.+)-(\d+)", path.stem)
    return bool(match) and int(match[2]) in WIDTHS and path.with_name(f"{match[1]}.webp").exists()


def make_variant(source: Path, size: tuple[int, int], width: int) -> tuple[bool, bool]:
    """Returns (the copy is worth serving, a file was written)."""
    target = source.with_name(f"{source.stem}-{width}.webp")
    limit = source.stat().st_size * MAX_RATIO
    if target.exists() and target.stat().st_mtime >= source.stat().st_mtime:
        return target.stat().st_size <= limit, False
    # An automatic height (0) rounds up; the nearest pixel keeps the proportions closest to the original.
    height = max(1, round(size[1] * width / size[0]))
    command = ["cwebp", *CWEBP_ARGS, "-resize", str(width), str(height), "-o", "-", "--", str(source)]
    data = subprocess.run(command, check=True, capture_output=True).stdout
    if len(data) > limit:
        return False, False
    target.write_bytes(data)
    return True, True


def main() -> int:
    if not shutil.which("cwebp"):
        print("image_variants: cwebp not found (brew install webp)", file=sys.stderr)
        return 1

    sources = sorted(p for p in (PUBLIC / "projects").rglob("*.webp") if not is_variant(p))
    sizes = {source: webp_size(source) for source in sources}
    jobs = [(source, width) for source in sources for width in WIDTHS if sizes[source][0] > width]
    with ThreadPoolExecutor(WORKERS) as pool:
        results = dict(zip(jobs, pool.map(lambda job: make_variant(job[0], sizes[job[0]], job[1]), jobs)))

    entries = {}
    for source, (w, h) in sizes.items():
        variants = [width for width in WIDTHS if results.get((source, width), (False, False))[0]]
        entries["/" + source.relative_to(PUBLIC).as_posix()] = {"w": w, "h": h, "variants": variants}
    # One line per image keeps diffs readable.
    lines = [f"  {json.dumps(key)}: {{ {json.dumps(entries[key])[1:-1]} }}" for key in sorted(entries)]
    MANIFEST.write_text("{\n" + ",\n".join(lines) + "\n}\n", encoding="utf-8")

    for (source, width), (kept, _) in results.items():
        if not kept:
            print(f"no {width} copy (saves under 15%): {source.relative_to(PUBLIC)}")
    written = sum(wrote for _, wrote in results.values())
    listed = sum(kept for kept, _ in results.values())
    print(f"image_variants: {len(sources)} images, {listed} variants listed, {written} written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
