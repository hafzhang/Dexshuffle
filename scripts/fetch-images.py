#!/usr/bin/env python3
"""Download official artwork and convert it to local WebP assets.

Usage:
    python scripts/fetch-images.py
    python scripts/fetch-images.py --force --workers 6
"""

from __future__ import annotations

import argparse
import concurrent.futures
import io
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image, features

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data" / "pokemon.json"
PUBLIC_DIR = ROOT / "public"
IMAGES_MANIFEST = PUBLIC_DIR / "images" / "images-manifest.json"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Download Pokémon artwork and convert to WebP.")
    parser.add_argument("--force", action="store_true", help="Re-download and overwrite existing images.")
    parser.add_argument("--workers", type=int, default=6, help="Concurrent download workers (default 6).")
    parser.add_argument("--quality", type=int, default=82, help="WebP quality (default 82).")
    parser.add_argument("--max-size", type=int, default=512, help="Max image edge in px (default 512).")
    return parser.parse_args()


def download(url: str, retries: int = 5) -> bytes:
    last_error: Exception | None = None
    for attempt in range(retries):
        try:
            request = urllib.request.Request(
                url,
                headers={"User-Agent": "DexShuffle-image-builder/1.0 (+https://pokeapi.co)"},
            )
            with urllib.request.urlopen(request, timeout=45) as response:
                return response.read()
        except Exception as error:  # noqa: BLE001 - retry any network/HTTP error
            last_error = error
            if attempt < retries - 1:
                time.sleep(1.0 * (2**attempt))
    raise RuntimeError(f"Failed to download {url}: {last_error}")


def convert_to_webp(raw: bytes, destination: Path, max_size: int, quality: int) -> int:
    destination.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(io.BytesIO(raw)) as image:
        image = image.convert("RGBA")
        image.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
        image.save(destination, "WEBP", quality=quality, method=4)
    return destination.stat().st_size


def local_path_for(public_path: str) -> Path:
    return PUBLIC_DIR / public_path.lstrip("/")


def process_one(task: dict, args: argparse.Namespace) -> dict:
    destination = local_path_for(task["publicPath"])
    if destination.exists() and destination.stat().st_size > 0 and not args.force:
        return {
            "id": task["id"],
            "kind": task["kind"],
            "status": "skipped",
            "bytes": destination.stat().st_size,
        }
    try:
        raw = download(task["source"])
        size = convert_to_webp(raw, destination, args.max_size, args.quality)
        return {"id": task["id"], "kind": task["kind"], "status": "ok", "bytes": size}
    except Exception as error:  # noqa: BLE001 - collect per-image failures
        return {
            "id": task["id"],
            "kind": task["kind"],
            "status": "error",
            "error": str(error),
        }


def main() -> int:
    args = parse_args()
    if not features.check("webp"):
        print("Pillow was built without WebP support. Install a Pillow build with WebP.", file=sys.stderr)
        return 1

    pokemon = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    tasks: list[dict] = []
    for entry in pokemon:
        if not entry.get("spriteSource"):
            print(f"[warn] missing spriteSource for #{entry['id']} {entry['name']}", file=sys.stderr)
            continue
        tasks.append(
            {
                "id": entry["id"],
                "kind": "regular",
                "source": entry["spriteSource"],
                "publicPath": entry["sprite"],
            }
        )
        shiny_source = entry.get("shinySpriteSource") or entry["spriteSource"]
        tasks.append(
            {
                "id": entry["id"],
                "kind": "shiny",
                "source": shiny_source,
                "publicPath": entry["shinySprite"],
            }
        )

    print(
        f"Images: {len(tasks)} tasks ({len(pokemon)} regular + {len(pokemon)} shiny), "
        f"workers={args.workers}, quality={args.quality}, max_size={args.max_size}"
    )
    started = time.time()
    results: list[dict] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(process_one, task, args) for task in tasks]
        for index, future in enumerate(concurrent.futures.as_completed(futures), start=1):
            result = future.result()
            results.append(result)
            if index % 100 == 0 or index == len(tasks):
                print(f"[images] {index}/{len(tasks)} ({time.time() - started:.1f}s)")

    errors = [result for result in results if result["status"] == "error"]
    ok = [result for result in results if result["status"] in ("ok", "skipped")]
    total_bytes = sum(result.get("bytes", 0) for result in ok)
    regular = [result for result in ok if result["kind"] == "regular"]
    shiny = [result for result in ok if result["kind"] == "shiny"]

    manifest = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "format": "webp",
        "quality": args.quality,
        "maxSize": args.max_size,
        "counts": {
            "regular": len(regular),
            "shiny": len(shiny),
            "total": len(ok),
            "failed": len(errors),
        },
        "totalBytes": total_bytes,
        "averageBytes": round(total_bytes / len(ok)) if ok else 0,
        "failures": errors,
    }
    IMAGES_MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    IMAGES_MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"Done in {time.time() - started:.1f}s: {len(ok)} images, "
        f"{total_bytes / (1024 * 1024):.1f} MB, {len(errors)} failed."
    )
    if errors:
        for error in errors[:20]:
            print(f"[error] #{error['id']} {error['kind']}: {error['error']}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
