"""Audit all aligned excavation footprints. Requires PyMuPDF and NumPy."""
import json
from pathlib import Path
import re
import statistics
import subprocess
import sys

import fitz
import numpy as np

FIELD = Path(__file__).resolve().parents[1] / "field"
THRESHOLD = 0.8


def footprint(svg):
    # Remove the stone bed and the centerline highlight before measuring excavated area.
    ink = re.sub(r'rgb\([^)]*\)', '#ffffff', svg).replace('#e3d8bf', '#ffffff').replace('#b9a992', '#382f29')
    with fitz.open(stream=ink.encode(), filetype="svg") as doc:
        pixels = doc[0].get_pixmap(matrix=fitz.Matrix(.5, .5), alpha=False)
        red = np.frombuffer(pixels.samples, dtype=np.uint8).reshape(pixels.h, pixels.w, 3)[:, :, 0]
        return int.from_bytes(np.packbits(red < 160).tobytes(), 'big')


def read_plans():
    program = """import {edition, planSvg} from './web/edition.mjs';
      for(let id=1;id<=4000;id++){
        const e=edition(id);
        console.log(JSON.stringify({id, family:e.form, svg:planSvg(e)}));
      }"""
    result = subprocess.run(["node", "--input-type=module", "-e", program], cwd=FIELD,
                            check=True, capture_output=True, text=True)
    return (json.loads(line) for line in result.stdout.splitlines())


def audit():
    families = {}
    for record in read_plans():
        mask = footprint(record['svg'])
        families.setdefault(record['family'], []).append((record['id'], mask, mask.bit_count()))
    exceeded = 0
    for family, editions in families.items():
        nearest = [0.] * len(editions)
        closest = (0., 0, 0)
        for i, (edition, mask, area) in enumerate(editions):
            for j in range(i):
                other, candidate, other_area = editions[j]
                shared = (mask & candidate).bit_count()
                overlap = shared / (area + other_area - shared)
                nearest[i] = max(nearest[i], overlap)
                nearest[j] = max(nearest[j], overlap)
                closest = max(closest, (overlap, edition, other))
        count = sum(x > THRESHOLD for x in nearest)
        exceeded += count
        print(f'{family}: median {statistics.median(nearest):.1%}, closest {closest[0]:.2%} '
              f'(#{closest[1]} / #{closest[2]}), {count} editions above {THRESHOLD:.0%}', flush=True)
    return int(exceeded > 0)


if __name__ == '__main__':
    sys.exit(audit())
