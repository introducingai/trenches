"""Compare actual SVG excavation paths with projected, pre-occlusion v3 floors."""
import hashlib
import re
import sys
import tempfile
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'parcels'))
import render
from palette import BONE, SIGNAL
import runpy
checks = runpy.run_path(str(ROOT/'qa/palette.py'))


def pixels(polygons):
    # Pixel centers in geometric fills, before strokes or bridge occlusion.
    result = set()
    for quad in polygons:
        for y in range(min(p[1] for p in quad), max(p[1] for p in quad)):
            hits = []
            for (a,b),(c,d) in zip(quad, quad[1:] + quad[:1]):
                if min(b,d) <= y < max(b,d):
                    hits.append(a + (c-a)*(y+.5-b)/(d-b))
            if hits:
                import math
                result.update((x,y) for x in range(math.ceil(min(hits)-.5),math.ceil(max(hits)-.5)))
    return result


def reference(model):
    for kind,ink,ps in render.draw(model):
        if kind != 'fill' or ink != BONE or len(ps)!=4:
            continue
        # Floor parallelograms have two positive screen-y edges from the rear.
        if ps[0][1]!=min(y for x,y in ps) or ps[2][1]!=max(y for x,y in ps):
            continue
        if model[0]==6:
            yield [(x-24,y-25) for x,y in ps]
        else:
            yield [(2*x-505,2*y-565) for x,y in ps]


def audit(tid):
    raw = (ROOT/f'parcels/recipes/{tid}.bin').read_bytes()
    svg = render.landscape(raw)
    assert svg == render.landscape(raw) and len(raw)<=512
    assert not checks['colour_errors'](svg.decode())
    root = ET.fromstring(svg)
    assert len([p for p in root.iter() if p.get('fill') == SIGNAL]) == 1
    d = root.find(".//*[@id='excavation']")[0].get('d')
    shapes = [[(int(x),int(y)) for x,y in re.findall(r'(-?\d+) (-?\d+)',s)]
              for s in d.split('Z') if s]
    wanted = pixels(reference(render.parse(raw)))
    seen = pixels(shapes)
    overlap = len(seen & wanted)/len(seen | wanted)
    assert overlap==1, overlap
    with tempfile.TemporaryDirectory() as tmp:
        file = Path(tmp)/'coast.svg'
        file.write_bytes(svg)
        red = checks['signal_share'](file)
        assert 0 < red < .08
    print(tid,len(svg),hashlib.sha256(svg).hexdigest(),len(seen),overlap,red)


if __name__=='__main__':
    audit(6)
    audit(9)
