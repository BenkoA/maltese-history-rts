#!/usr/bin/env python3
"""
Chronicles of Malta — Draw Things Watercolor/Ink Sprite Cleaner & Phaser 3 Atlas Packer.

Requires Python 3.14+ and Pillow (`pip install pillow`).

Usage:
    python3 scripts/build_sprites.py
    python3 scripts/build_sprites.py --input raw_sprites --output public/assets --padding 2

Contract:
- Reads `.png` files recursively from `raw_sprites/` (frame key = relative stem, e.g.
  `raw_sprites/units/luzzu.png` -> `"units/luzzu"` and flat `raw_sprites/builder.png` -> `"builder"`).
- Removes near-white watercolor paper background using edge-connected floodfill
  plus anti-aliased alpha feathering on the boundary pixels.
- Trims transparent borders cleanly.
- Packs all cleaned frames into `public/assets/malta_atlas.png` and
  `public/assets/malta_atlas.json` using Phaser 3 JSON Hash format.
"""

from __future__ import annotations

import argparse
import json
import math
from collections import deque
from pathlib import Path
from typing import Dict, List, Tuple

from PIL import Image


def is_paper_pixel(r: int, g: int, b: int, a: int, threshold: int) -> bool:
    """Return True if pixel is transparent or near-white watercolor paper."""
    if a < 16:
        return True
    luminance = 0.299 * r + 0.587 * g + 0.114 * b
    max_channel = max(r, g, b)
    min_channel = min(r, g, b)
    saturation = max_channel - min_channel
    return luminance >= threshold and saturation <= 32


def clean_watercolor_background(
    img: Image.Image,
    threshold: int = 236,
    feather_radius: int = 1,
    max_size: int = 256,
) -> Image.Image:
    """
    Remove edge-connected near-white paper background via BFS floodfill
    and apply subtle anti-aliased alpha feathering along the foreground edge.
    """
    rgba = img.convert("RGBA")
    width, height = rgba.size
    pixels = rgba.load()
    if pixels is None:
        return rgba

    visited = [[False] * width for _ in range(height)]
    background = [[False] * width for _ in range(height)]
    queue: deque[Tuple[int, int]] = deque()

    # Seed BFS from all 4 image edges
    for x in range(width):
        for y in (0, height - 1):
            r, g, b, a = pixels[x, y]
            if is_paper_pixel(r, g, b, a, threshold):
                visited[y][x] = True
                queue.append((x, y))

    for y in range(height):
        for x in (0, width - 1):
            if not visited[y][x]:
                r, g, b, a = pixels[x, y]
                if is_paper_pixel(r, g, b, a, threshold):
                    visited[y][x] = True
                    queue.append((x, y))

    while queue:
        cx, cy = queue.popleft()
        background[cy][cx] = True
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < width and 0 <= ny < height and not visited[ny][nx]:
                r, g, b, a = pixels[nx, ny]
                if is_paper_pixel(r, g, b, a, threshold):
                    visited[ny][nx] = True
                    queue.append((nx, ny))

    # Clear background pixels
    for y in range(height):
        for x in range(width):
            if background[y][x]:
                pixels[x, y] = (0, 0, 0, 0)

    # Anti-aliased edge feathering for foreground pixels adjacent to background
    if feather_radius > 0:
        for y in range(height):
            for x in range(width):
                if background[y][x]:
                    continue
                r, g, b, a = pixels[x, y]
                if a == 0:
                    continue
                touches_bg = False
                for dy in range(-feather_radius, feather_radius + 1):
                    for dx in range(-feather_radius, feather_radius + 1):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < width and 0 <= ny < height and background[ny][nx]:
                            touches_bg = True
                            break
                    if touches_bg:
                        break
                if touches_bg:
                    luminance = 0.299 * r + 0.587 * g + 0.114 * b
                    if luminance > threshold - 28:
                        fade = max(0.15, min(1.0, (threshold - luminance + 28) / 48.0))
                        pixels[x, y] = (r, g, b, int(a * fade))

    # Trim transparent border
    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)

    # Downscale oversized sprites while preserving aspect ratio (4x retina for 48-64px game tiles)
    if max_size > 0 and max(rgba.width, rgba.height) > max_size:
        rgba.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)

    return rgba


def pack_shelf_atlas(
    frames: List[Tuple[str, Image.Image]],
    padding: int = 2,
) -> Tuple[Image.Image, Dict[str, dict]]:
    """
    Pack cleaned frames into a power-of-two friendly shelf atlas
    and generate Phaser 3 JSON Hash frame metadata.
    """
    if not frames:
        raise ValueError("No frames to pack.")

    # Sort tallest first for compact shelf packing
    sorted_frames = sorted(frames, key=lambda item: item[1].height, reverse=True)
    total_area = sum((im.width + padding) * (im.height + padding) for _, im in sorted_frames)
    target_width = max(
        256,
        min(2048, 1 << math.ceil(math.log2(max(256, int(math.sqrt(total_area) * 1.25))))),
    )

    placements: List[Tuple[str, Image.Image, int, int]] = []
    cursor_x = padding
    cursor_y = padding
    shelf_height = 0
    max_used_width = 0

    for key, im in sorted_frames:
        w, h = im.size
        if cursor_x + w + padding > target_width:
            cursor_x = padding
            cursor_y += shelf_height + padding
            shelf_height = 0
        placements.append((key, im, cursor_x, cursor_y))
        cursor_x += w + padding
        shelf_height = max(shelf_height, h)
        max_used_width = max(max_used_width, cursor_x)

    atlas_width = max(64, max_used_width)
    atlas_height = max(64, cursor_y + shelf_height + padding)
    atlas = Image.new("RGBA", (atlas_width, atlas_height), (0, 0, 0, 0))

    json_frames: Dict[str, dict] = {}
    for key, im, x, y in placements:
        atlas.paste(im, (x, y))
        w, h = im.size
        json_frames[key] = {
            "frame": {"x": x, "y": y, "w": w, "h": h},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": w, "h": h},
            "sourceSize": {"w": w, "h": h},
        }

    return atlas, json_frames


def build_atlas(
    input_dir: Path,
    output_dir: Path,
    padding: int = 2,
    threshold: int = 236,
    max_size: int = 256,
) -> None:
    """Process all PNG sprites in `input_dir` and write Phaser 3 atlas files."""
    if not input_dir.exists():
        print(f"[build_sprites] Input directory '{input_dir}' does not exist. Creating it.")
        input_dir.mkdir(parents=True, exist_ok=True)
        return

    png_files = sorted(input_dir.rglob("*.png"))
    if not png_files:
        print(f"[build_sprites] No .png files found in '{input_dir}'. Procedural fallbacks will be used.")
        return

    cleaned_frames: List[Tuple[str, Image.Image]] = []
    for path in png_files:
        rel_stem = path.relative_to(input_dir).with_suffix("").as_posix()
        with Image.open(path) as raw_img:
            cleaned = clean_watercolor_background(
                raw_img,
                threshold=threshold,
                max_size=max_size,
            )
            cleaned_frames.append((rel_stem, cleaned))
            print(f"  Cleaned '{rel_stem}' -> {cleaned.width}x{cleaned.height}")

    atlas_img, json_frames = pack_shelf_atlas(cleaned_frames, padding=padding)
    output_dir.mkdir(parents=True, exist_ok=True)

    atlas_png_path = output_dir / "malta_atlas.png"
    atlas_json_path = output_dir / "malta_atlas.json"

    atlas_img.save(atlas_png_path, format="PNG", optimize=True)
    payload = {
        "frames": json_frames,
        "meta": {
            "app": "Chronicles of Malta Sprite Packer",
            "version": "1.0",
            "image": "malta_atlas.png",
            "format": "RGBA8888",
            "size": {"w": atlas_img.width, "h": atlas_img.height},
            "scale": "1",
        },
    }
    atlas_json_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"[build_sprites] Packed {len(json_frames)} frames into {atlas_png_path} ({atlas_img.width}x{atlas_img.height})")


def main() -> None:
    parser = argparse.ArgumentParser(description="Clean Draw Things sprites and pack Phaser 3 atlas.")
    parser.add_argument("--input", type=Path, default=Path("raw_sprites"), help="Input directory of raw PNGs")
    parser.add_argument("--output", type=Path, default=Path("public/assets"), help="Output directory for atlas")
    parser.add_argument("--padding", type=int, default=2, help="Pixel padding between frames")
    parser.add_argument("--threshold", type=int, default=236, help="Luminance threshold for paper removal")
    parser.add_argument("--max-size", type=int, default=256, help="Max width/height per sprite in px (0 = no resize)")
    args = parser.parse_args()

    build_atlas(
        input_dir=args.input,
        output_dir=args.output,
        padding=args.padding,
        threshold=args.threshold,
        max_size=args.max_size,
    )


if __name__ == "__main__":
    main()
