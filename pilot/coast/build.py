"""Produce a standalone offline founder rehearsal from the Genesis kit."""
import base64
import hashlib
import json
import sys
from pathlib import Path


HERE = Path(__file__).resolve().parent
ROOT = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2]).resolve()
if ROOT == OUT or ROOT in OUT.parents:
    raise ValueError('Use a separate output directory outside the kit')
sys.path[:0] = [str(ROOT/'parcels'), str(ROOT/'residents/rig')]
import render
import compose

from listener import distil

def digest(b):
    return hashlib.sha256(b).hexdigest()

def read(path):
    return json.loads(path.read_text(encoding='utf8'))

def image(b):
    return 'data:image/svg+xml;base64,' + base64.b64encode(b).decode()

def study(key, tid, family, title):
    stem = ROOT/'parcels/recipes'/str(tid)
    raw=stem.with_suffix('.bin').read_bytes()
    info=read(stem.with_suffix('.json'))
    genome=read(ROOT/'residents/rig/founders.json')[key]
    model=render.parse(raw)
    if (model[:2] != (tid, family) or genome['trench']!=tid or genome['family']!=family
            or info['editionId']!=tid or info['recipeSha256']!=digest(raw)
            or len(raw)!=info['recipeBytes'] or len(raw)>512 or info['family']!=render.FAMILIES[family]):
        raise ValueError('Founder or recipe mismatch')
    resident=compose.compose(genome)[0].encode()
    if len(resident)>24576:
        raise ValueError('Oversize resident')
    art=render.landscape(raw)
    folder=OUT/key
    render.rebuild(raw,folder)
    plate=(folder/'plate.svg').read_bytes()
    expected=read(ROOT/'inventory.json')['public/'+('court' if tid==6 else 'traverse')+'/plate.svg']['sha256']
    if digest(plate)!=expected:
        raise ValueError('Legacy plate changed')
    (folder/'study.svg').write_bytes(art)
    (folder/'resident.svg').write_bytes(resident)
    return dict(id=tid,name=genome['name'],title=title,site=info['source']['site'],family=info['family'],
                recipeBytes=len(raw),residentBytes=len(resident),artBytes=len(art),
                recipe=digest(raw),original=digest(plate),portrait=digest(resident),study=digest(art),
                images=list(map(image,[art,resident,plate])))

pairs=[study('lobo',6,1,'The sounding stair'),study('graft',9,0,'The stitched pass')]
manifest=dict(version='listening-coast-study/1',pairs=pairs,signal=distil(read(HERE/'sample.json')))
if (HERE/'index.in').exists():
    data=json.dumps(manifest,ensure_ascii=True,separators=(',',':')).replace('<','\\u003c')
    (OUT/'Listening-Coast.html').write_text((HERE/'index.in').read_text().replace('__DATA__',data),encoding='utf8')
for pair in pairs:
    del pair['images']
(OUT/'record.json').write_text(json.dumps(manifest,indent=2)+'\n')
