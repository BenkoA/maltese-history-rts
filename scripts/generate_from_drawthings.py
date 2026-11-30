import argparse
import base64
import json
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path


def check_server(base_url: str) -> dict:
    """Verify the Draw Things HTTP server is reachable and fetch active config."""
    root_url = base_url.split("/sdapi/")[0] + "/"
    req = urllib.request.Request(root_url, method="GET")
    with urllib.request.urlopen(req, timeout=5) as resp:
        return json.loads(resp.read().decode("utf-8"))


def generate_sprite(
    api_url: str, payload: dict, timeout: float | None = 1200
) -> list[bytes]:
    """POST a txt2img request to Draw Things and return decoded PNG bytes."""
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        api_url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    # Local generation can take several minutes depending on Mac chip and model size
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    images_b64 = data.get("images", [])
    return [base64.b64decode(b64) for b64 in images_b64]


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Batch generate Maltese RTS sprites via Draw Things HTTP API."
    )
    parser.add_argument(
        "--manifest",
        default="scripts/sprites_manifest.json",
        help="Path to the JSON sprite manifest",
    )
    parser.add_argument(
        "--only",
        nargs="*",
        help="Optional list of specific sprite IDs to regenerate (e.g. --only luzzu_boat_01)",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Overwrite existing PNG files instead of skipping them",
    )
    parser.add_argument(
        "--pack",
        action="store_true",
        help="Automatically run scripts/build_sprites.py after generation finishes",
    )
    parser.add_argument(
        "--timeout",
        type=float,
        default=1200,
        help="Request timeout in seconds per sprite (default: 1200; use 0 for no timeout)",
    )
    args = parser.parse_args()

    manifest_path = Path(args.manifest)
    if not manifest_path.exists():
        sys.exit(f"Manifest not found: {manifest_path}")

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    api_url: str = manifest["api_url"]
    out_dir = Path(manifest.get("output_dir", "raw_assets"))
    out_dir.mkdir(parents=True, exist_ok=True)
    defaults: dict = manifest.get("defaults", {})

    try:
        server_info = check_server(api_url)
        active_model = server_info.get("model", "active UI model")
        print(f"Connected to Draw Things API ({api_url}) | Model: {active_model}")
    except Exception as exc:
        sys.exit(
            f"Could not connect to Draw Things at {api_url}.\n"
            f"Make sure Draw Things is open and Advanced -> API Server (HTTP, Port 7860) is enabled.\n"
            f"Details: {exc}"
        )

    sprites = manifest.get("sprites", [])
    if args.only:
        only_set = set(args.only)
        sprites = [s for s in sprites if s["id"] in only_set]

    total = len(sprites)
    for idx, item in enumerate(sprites, start=1):
        sprite_id: str = item["id"]
        primary_file = out_dir / f"{sprite_id}.png"

        if primary_file.exists() and not args.force:
            print(f"[{idx}/{total}] Skipping {sprite_id} (already exists; use --force to regenerate)")
            continue

        full_prompt = item["prompt"] + item.get(
            "style_suffix", defaults.get("style_suffix", "")
        )
        payload = {
            "prompt": full_prompt,
            "negative_prompt": item.get(
                "negative_prompt", defaults.get("negative_prompt", "")
            ),
            "width": item.get("width", defaults.get("width", 512)),
            "height": item.get("height", defaults.get("height", 512)),
            "steps": item.get("steps", defaults.get("steps", 28)),
            "cfg_scale": item.get("cfg_scale", defaults.get("cfg_scale", 7.0)),
            "sampler_name": item.get(
                "sampler_name", defaults.get("sampler_name", "DPM++ 2M Karras")
            ),
            "seed": item.get("seed", defaults.get("seed", -1)),
            "batch_size": item.get("batch_size", defaults.get("batch_size", 1)),
        }
        # Optional explicit model override if specified in manifest
        if "model" in item or "model" in defaults:
            payload["model"] = item.get("model", defaults["model"])

        print(f"[{idx}/{total}] Generating {sprite_id}...")
        t0 = time.time()
        request_timeout = None if args.timeout <= 0 else args.timeout
        try:
            png_list = generate_sprite(api_url, payload, timeout=request_timeout)
        except (urllib.error.URLError, TimeoutError) as exc:
            print(f"  ERROR generating {sprite_id}: {exc}")
            continue

        for img_idx, png_bytes in enumerate(png_list):
            target = (
                primary_file
                if img_idx == 0
                else out_dir / f"{sprite_id}_v{img_idx + 1}.png"
            )
            target.write_bytes(png_bytes)
            print(f"  Saved {target} ({time.time() - t0:.1f}s)")

    if args.pack:
        packer = Path("scripts/build_sprites.py")
        if packer.exists():
            print("\nRunning sprite atlas packer...")
            subprocess.run([sys.executable, str(packer)], check=True)
        else:
            print(f"\nPacker script not found at {packer}, skipping packing.")


if __name__ == "__main__":
    main()