"""Verify the distributed RGB fixtures, optionally re-derive them from USGS source files."""

import argparse
import hashlib
import io
import json
from pathlib import Path
from urllib.request import urlopen

from PIL import Image, ImageOps


def digest(data):
    return hashlib.sha256(data).hexdigest()


def verify(clip, root, originals, from_usgs):
    image_size = (clip["width"], clip["height"])
    pixels = (root / clip["rgb"]).read_bytes()
    if len(pixels) != 3 * image_size[0] * image_size[1] or digest(pixels) != clip["sha256"]:
        raise ValueError(f'{clip["id"]}: unexpected RGB size or digest')
    with Image.open(root / clip["preview"]) as preview:
        if preview.format != "PNG" or preview.mode != "RGB" or preview.size != image_size or preview.tobytes() != pixels:
            raise ValueError(f'{clip["id"]}: PNG and RGB fixtures disagree')
    if originals is None and not from_usgs:
        return
    if from_usgs:
        with urlopen(clip["originalUrl"], timeout=120) as response:
            original = response.read()
    else:
        original = (originals / (clip["id"] + ".source")).read_bytes()
    if digest(original) != clip["originalSha256"]:
        raise ValueError(f'{clip["id"]}: source-file digest differs')
    with Image.open(io.BytesIO(original)) as image:
        oriented = ImageOps.exif_transpose(image).convert("RGB")
        derived = oriented.crop(clip["crop"]).resize(image_size, Image.Resampling.LANCZOS)
        if derived.tobytes() != pixels:
            raise ValueError(f'{clip["id"]}: source-file derivative differs')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    options = parser.add_mutually_exclusive_group()
    options.add_argument("--originals", type=Path, help="Read pinned originals in DIR/<id>.source.")
    options.add_argument("--from-usgs", action="store_true", help="Fetch the three pinned source files from USGS (about 98 MB).")
    args = parser.parse_args()
    root = Path(__file__).resolve().parent
    manifest = json.loads((root / "manifest.json").read_text())
    for clip in manifest["clips"]:
        verify(clip, root, args.originals, args.from_usgs)
        print(f'{clip["id"]}: {clip["width"]} × {clip["height"]} verified')


if __name__ == "__main__":
    main()
