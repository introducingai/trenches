"""Export reviewed founder relationships for offline integration experiments."""
import json
from hashlib import sha256
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
# Sheet order is part of the art reference. Court names are studies only.
STUDIES = (
    (3132, 'Console', 'Returned enclosure', 'squares', 'terracotta terraces', 'mint grille'),
    (9, 'Dr. Graft', 'Folded traverse', 'fractured', 'plum ravine', 'stitched bridges'),
    (43, 'Vozinha', 'Evaluation comb', 'tines', 'tidal galleries', 'mint fins'),
    (6, 'Lobo', 'Sounding court', 'rings', 'chalk spiral', 'survey ticks'),
)


def read(path):
    return json.loads(path.read_text(encoding='utf8'))


def catalogue(root=ROOT):
    rig = root / 'residents/rig'
    families = read(rig / 'rig.json')['families']
    founders = list(read(rig / 'founders.json').values())
    if len(founders) != len(STUDIES):
        raise ValueError('Review founder count before export')
    rows = []
    for panel, (tid, name, family, motif, place, detail) in enumerate(STUDIES, 1):
        matches = [g for g in founders if g['trench'] == tid]
        if len(matches) != 1 or matches[0]['name'] != name:
            raise ValueError(f'Founder mismatch at {tid}')
        resident = matches[0]
        stem = root / 'parcels/recipes' / str(tid)
        info = read(stem.with_suffix('.json'))
        data = stem.with_suffix('.bin').read_bytes()
        digest = sha256(data).hexdigest()
        if (len(data) > 512 or len(data) != info['recipeBytes']
                or digest != info['recipeSha256'] or info['editionId'] != tid
                or data[:4] != b'STP1' or int.from_bytes(data[4:6], 'little') != tid
                or data[6] != resident['family'] or info['catalogueVersion'] != 3
                or info['family'] != family or families[str(resident['family'])] != motif):
            raise ValueError(f'Review recipe, family and disc for {tid}')
        rows.append(dict(panel=panel, trenchId=tid, family=family, resident=name,
                         kin=resident['kin'], craft=resident['craft'], disc=motif,
                         recipeBytes=len(data), recipeSha256=digest,
                         study=dict(place=place, echo=detail)))
    return dict(schema='trenches/founder-study/1', pairs=rows)


if __name__ == '__main__':
    print(json.dumps(catalogue(), ensure_ascii=False, indent=2))
