#!/usr/bin/env python3
"""Write the 1200 x 630 pictures that link previews show, into public/share/.

One per project (project-<id>.jpg): the middle of its hero image, as named in
src/data/projectData.json. One for the other pages (site.jpg): the logo on #0d0d0d.
Run it after adding a project or changing a hero image, and commit the results.
Needs macOS (`sips`) and `cwebp` (brew install webp); otherwise stdlib only.
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from image_variants import PUBLIC, ROOT, webp_size

OUT = PUBLIC / "share"
WIDTH, HEIGHT = 1200, 630
LOGO_WIDTH = 600
BACKGROUND = "0d0d0d"  # the site's background, also behind transparent parts of a picture
MAX_BYTES = 200_000
QUALITIES = (88, 82, 76, 70, 64, 58, 52)
SRGB = "/System/Library/ColorSync/Profiles/sRGB Profile.icc"


def flatten(source: Path, target: Path, *args: str) -> None:
    """A lossless, opaque copy of the source, with its color profile."""
    command = ["cwebp", "-quiet", "-lossless", "-metadata", "icc", "-blend_alpha", f"0x{BACKGROUND}", *args]
    subprocess.run([*command, "-o", str(target), "--", str(source)], check=True)


def write_jpeg(source: Path, target: Path, *args: str) -> None:
    """The best quality that fits the size limit."""
    for quality in QUALITIES:
        command = ["sips", "-s", "format", "jpeg", "-s", "formatOptions", str(quality), *args]
        subprocess.run([*command, str(source), "--out", str(target)], check=True, capture_output=True)
        if target.stat().st_size <= MAX_BYTES:
            print(f"{target.relative_to(ROOT)}: {target.stat().st_size // 1000} KB, quality {quality}")
            return
    raise SystemExit(f"share_images: {target.name} is over {MAX_BYTES // 1000} KB at every quality")


def main() -> int:
    for tool in ("cwebp", "sips"):
        if not shutil.which(tool):
            print(f"share_images: {tool} not found", file=sys.stderr)
            return 1

    OUT.mkdir(exist_ok=True)
    projects = json.loads((ROOT / "src" / "data" / "projectData.json").read_text(encoding="utf-8"))
    with tempfile.TemporaryDirectory() as folder:
        flat = Path(folder) / "flat.webp"
        for project_id, project in projects.items():
            hero = PUBLIC / project["images"][project["heroImage"]].lstrip("/")
            w, h = webp_size(hero)
            crop_w, crop_h = min(w, round(h * WIDTH / HEIGHT)), min(h, round(w * HEIGHT / WIDTH))
            crop = [(w - crop_w) // 2, (h - crop_h) // 2, crop_w, crop_h]
            flatten(hero, flat, "-crop", *map(str, crop), "-resize", str(WIDTH), str(HEIGHT))
            write_jpeg(flat, OUT / f"project-{project_id}.jpg", "-m", SRGB)
        flatten(PUBLIC / "sago-logo.png", flat, "-resize", str(LOGO_WIDTH), "0")
        write_jpeg(flat, OUT / "site.jpg", "-p", str(HEIGHT), str(WIDTH), "--padColor", BACKGROUND)
    return 0


if __name__ == "__main__":
    sys.exit(main())
