#!/usr/bin/env python3
"""Render every kin with every above-the-neck item and collar on the Resident rig, and fail on any clash.

Checks (Trait System v1, "Fit rules above the neck"):
  1. availability is read from the part files: an item fits a class only if it has a drawing for it;
  2. zones: head-side parts stay above the head line, garments below the garment line;
  3. both eyes stay visible: the composite matches the bare head inside each eye;
  4. the mask's main ink differs from the face's;
  5. exactly one signal element per Resident, and only palette inks (qa/palette.py rules);
  6. kin stay distinct: silhouettes of different kin at 64 px overlap less than 90%.
Writes residents/rig/compat.json, the generated compatibility table.
"""
import itertools, json, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RIGDIR = ROOT / 'residents' / 'rig'
sys.path.insert(0, str(RIGDIR)); sys.path.insert(0, str(ROOT / 'qa'))
import compose as C
src = (ROOT / 'qa' / 'palette.py').read_text(encoding='utf-8').split("if __name__")[0]
QP = {'__file__': str(ROOT / 'qa' / 'palette.py')}; exec(src, QP)

RIG = C.RIG
items = lambda d: sorted({p.stem.split('.')[0] for p in (RIGDIR / 'parts' / d).glob('*.part')})
MASKS, HEADGEAR, COLLARS = items('mask'), items('headgear'), items('collar')
HEAD_SIDE, GARMENT_SIDE = ('head', 'markings', 'mask', 'headgear'), ('garment', 'overlay')
BASE = {'craft': 'captionist', 'garment': 'cowlrobe', 'overlay': None, 'tool': 'brush',
        'trench': 3132, 'family': 2, 'bed': 'ironstone', 'colourway': 'A', 'markings': None}


def raster(svg, size):
    with tempfile.TemporaryDirectory() as d:
        s, p = Path(d) / 'a.svg', Path(d) / 'a.png'
        s.write_text(svg, encoding='utf-8')
        subprocess.run(['rsvg-convert', '-w', str(size), '-h', str(size), str(s), '-o', str(p)], check=True)
        w, h, ch, rows = QP['png_pixels'](p.read_bytes())
        return [[tuple(r[x*ch:x*ch+3]) for x in range(w)] for r in rows]


def ys(ops):
    for op in ops:
        if op[0] in ('p', 'l'):
            for _, y in op[-1]:
                yield y
        elif op[0] == 'c':
            yield op[3] - op[4]; yield op[3] + op[4]


def strip(svg, keep_layers, layers, roles):
    body = []
    for name, ops in layers:
        if name in keep_layers:
            body += C.emit(ops, roles)
    return svg.split('<rect')[0] + f'<rect width="1024" height="1024" fill="{C.P.BONE}"/>' + ''.join(body) + '</svg>\n'


def main():
    errors, table, silh = [], {}, {}
    zones = RIG['zones']
    for kin_name, kin in RIG['kin'].items():
        av = {'mask': [m for m in MASKS if C.load(f'mask/{m}.{kin["face"]}')],
              'headgear': [h for h in HEADGEAR if C.load(f'headgear/{h}.{kin["crown"]}')],
              'collar': COLLARS}
        table[kin_name] = {**{k: kin[k] for k in ('crown', 'face', 'neck')}, **av}
        for mask, hg, collar in itertools.product(av['mask'], [None] + av['headgear'], av['collar']):
            g = {**BASE, 'kin': kin_name, 'mask': mask, 'headgear': hg, 'collar': collar}
            label = f'{kin_name}/{mask}/{hg or "none"}/{collar}'
            svg, info = C.compose(g)
            for name, ops in info['layers']:
                if name in HEAD_SIDE and max(ys(ops)) > zones['head']['maxY']:
                    errors.append(f'{label}: {name} reaches below the head line')
                if name in GARMENT_SIDE and min(ys(ops)) < zones['garment']['minY']:
                    errors.append(f'{label}: {name} reaches above the garment line')
            errors += [f'{label}: {e}' for e in QP['colour_errors'](svg)]
            if svg.count(f'"{C.P.SIGNAL}"') != 1:
                errors.append(f'{label}: {svg.count(chr(34) + C.P.SIGNAL + chr(34))} signal elements, need exactly 1')
            mask_ops = dict(info['layers']).get('mask', [])
            if mask_ops and C.ink(mask_ops[0][1], info['roles']) == C.ink('$skin', info['roles']):
                errors.append(f'{label}: mask and face share an ink')
            full = raster(svg, 256)
            bare = raster(strip(svg, ('head',), info['layers'], info['roles']), 256)
            for (ex, ey, er) in info['eyes']:
                pts = [(x, y) for x in range(ex - er, ex + er + 1) for y in range(ey - er, ey + er + 1)
                       if (x - ex) ** 2 + (y - ey) ** 2 <= er * er]
                same = sum(full[y][x] == bare[y][x] for x, y in pts) / len(pts)
                if same < 0.9:
                    errors.append(f'{label}: eye at {ex},{ey} is {100 - same * 100:.0f}% covered')
        g = {**BASE, 'kin': kin_name, 'mask': av['mask'][0], 'headgear': None, 'collar': 'band'}
        svg, info = C.compose(g)
        px = raster(strip(svg, ('head', 'neck', 'collar', 'garment'), info['layers'], info['roles']), 64)
        bone = px[0][0]
        silh[kin_name] = {(x, y) for y in range(64) for x in range(64) if px[y][x] != bone}
    founders = json.loads((RIGDIR / 'founders.json').read_text(encoding='utf-8'))
    for key, g in founders.items():
        svg, _ = C.compose(g)
        errors += [f'founder {key}: {e}' for e in QP['colour_errors'](svg)]
        if svg.count(f'"{C.P.SIGNAL}"') != 1:
            errors.append(f'founder {key}: needs exactly one signal element')
    for a, b in itertools.combinations(silh, 2):
        iou = len(silh[a] & silh[b]) / len(silh[a] | silh[b])
        if iou >= 0.9:
            errors.append(f'{a} and {b} silhouettes overlap {iou:.0%} at 64 px')
    (RIGDIR / 'compat.json').write_text(json.dumps(table, indent=1) + '\n', encoding='utf-8')
    combos = sum(len(t['mask']) * (len(t['headgear']) + 1) * len(t['collar']) for t in table.values())
    if errors:
        print('\n'.join(errors)); sys.exit(1)
    print(f'{combos} kin x mask x headgear x collar renders pass zones, eyes, signal and palette; '
          f'{len(silh)} kin silhouettes distinct at 64 px; {len(founders)} founders pass.')


if __name__ == '__main__':
    main()
