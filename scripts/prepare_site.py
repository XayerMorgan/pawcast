#!/usr/bin/env python3
"""Copy runtime site files into site/ for Netlify publish.

docs/, tests/, markdown, and build sources stay in the repo and are not published.
"""
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site"

FILES = [
    "weather.html",
    "styles.css",
    "app.js",
    "sw.js",
    "manifest.webmanifest",
    "pawcast.html",
    "logo-96.webp",
    "favicon-32.png",
    "icon-180.png",
    "icon-192.png",
    "icon-512.png",
    "icon-maskable-512.png",
    "field_station_day.webp",
    "field_station_day.jpg",
    "field_station_night.webp",
    "field_station_night.jpg",
]

ASSET_DIRS = [
    Path("assets/charlie"),
]


def main() -> None:
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)

    for name in FILES:
        src = ROOT / name
        if not src.exists():
            raise SystemExit(f"Missing publish file: {name}")
        shutil.copy2(src, OUT / name)

    for rel in ASSET_DIRS:
        src = ROOT / rel
        dest = OUT / rel
        dest.mkdir(parents=True, exist_ok=True)
        for path in src.iterdir():
            if path.is_file():
                shutil.copy2(path, dest / path.name)

    print(f"Prepared {OUT} ({sum(1 for _ in OUT.rglob('*') if _.is_file())} files)")


if __name__ == "__main__":
    main()
