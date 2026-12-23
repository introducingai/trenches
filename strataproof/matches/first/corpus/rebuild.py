"""Reconstruct and verify the RGB crops with Pillow from already downloaded, pinned PNGs."""
from argparse import ArgumentParser
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from PIL import Image


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('sources', type=Path, help='directory containing the three original PNGs')
    args = parser.parse_args()
    home = Path(__file__).resolve().parent
    manifest = json.loads((home / 'manifest.json').read_text())
    for row in manifest['assets']:
        data = (args.sources / (row['id'] + '.png')).read_bytes()
        if sha256(data).hexdigest() != row['sourceSha256']:
            raise SystemExit(f"Source bytes differ for {row['id']}")
        image = Image.open(BytesIO(data))
        if image.mode != 'RGB' or image.size != (row['originalWidth'], row['originalHeight']):
            raise SystemExit(f"Source dimensions or format differ for {row['id']}")
        w, h = row['width'], row['height']
        stride = row['selection']['stride']
        draw = sha256(bytes.fromhex(manifest['seedHex']) + b'/' + row['id'].encode('ascii')).digest()
        ox = int.from_bytes(draw[:8], 'big') % (image.width - (w - 1) * stride)
        oy = int.from_bytes(draw[8:16], 'big') % (image.height - (h - 1) * stride)
        if (ox, oy) != (row['selection']['x'], row['selection']['y']):
            raise SystemExit(f"Selection differs for {row['id']}")
        px = image.load()
        rgb = bytes(channel for y in range(h) for x in range(w) for channel in px[ox + stride*x, oy + stride*y])
        if sha256(rgb).hexdigest() != row['pixelSha256'] or rgb != (home / row['rgb']).read_bytes():
            raise SystemExit(f"Reference pixels differ for {row['id']}")
        print(row['id'], len(rgb), row['pixelSha256'])


if __name__ == '__main__':
    main()
