#!/usr/bin/env python3
"""Render every kin with every above-the-neck item and collar on the Resident rig, and fail on any clash.

Checks (Trait System v1, "Fit rules above the neck"):
  1. availability is read from the part files: an item fits a class only if it has a drawing for it;
  2. zones: head-side parts stay above the head line; garments, overlays and collars below the garment
     line; tools inside the hand zone. Checked on every part file, every combination and every founder;
  3. both eyes stay visible: the composite matches the bare head inside each eye;
  4. the mask's main ink (the one covering most area) differs from the face's ink;
  5. exactly one signal element per Resident, and only palette inks (qa/palette.py rules);
  6. kin stay distinct: silhouettes of different kin at 64 px overlap less than 90%;
  7. every composed Resident and founder SVG is at most 24 KB (LOCKED), including each kin's heaviest
     genome (heaviest mask, headgear, garment, overlay, collar, tool and disc family per craft);
  8. every head declares exactly two eyes, so the open-eyes check can never pass by having nothing to check.
Writes residents/rig/compat.json, the generated compatibility table, only when every check passes.
"""
import itertools, json, re, subprocess, sys, tempfile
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
HEAD_SIDE, GARMENT_SIDE = ('markings', 'mask', 'headgear'), ('garment', 'overlay', 'collar')
SVG_BUDGET = 24 * 1024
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
        elif op[0] == 'ring':
            yield op[4] - op[5]; yield op[4] + op[5]
        elif op[0] == 'd':
            yield from (y for _, y in C.path_points(op[2]))


def xs(ops):
    for op in ops:
        if op[0] in ('p', 'l'):
            for x, _ in op[-1]:
                yield x
        elif op[0] == 'c':
            yield op[2] - op[4]; yield op[2] + op[4]
        elif op[0] == 'ring':
            yield op[3] - op[5]; yield op[3] + op[5]
        elif op[0] == 'd':
            yield from (x for x, _ in C.path_points(op[2]))


def zone_errors(label, name, ops, zones):
    """The zone rules for one layer or part, by its kind."""
    out, y, x = [], list(ys(ops)), list(xs(ops))
    if not y:
        return out
    if name == 'head' and max(y) > zones['head']['neckMaxY']:
        out.append(f'{label}: head reaches below the neck line, where the garment no longer covers it')
    if name in HEAD_SIDE and max(y) > zones['head']['maxY']:
        out.append(f'{label}: {name} reaches below the head line')
    if name in GARMENT_SIDE and min(y) < zones['garment']['minY']:
        out.append(f'{label}: {name} reaches above the garment line')
    if name == 'tool' and (min(x) < zones['hand']['minX'] or min(y) < zones['hand']['minY']):
        out.append(f'{label}: tool leaves the hand zone')
    return out


def area(op):
    """Filled area of one cut line in grid units, even-odd like the renderer (an outline ring counts as a ring)."""
    import numpy as np
    from PIL import Image, ImageDraw
    if op[0] == 'c':
        return 3.1416 * op[4] ** 2
    if op[0] == 'p':
        polys = [list(op[-1])]
    elif op[0] == 'd':
        polys = [C.path_points('M' + sub) for sub in op[2].split('M') if sub.strip()]
    else:
        return 0
    acc = np.zeros((512, 512), bool)
    for pts in polys:
        if len(pts) < 3:
            continue
        im = Image.new('1', (512, 512), 0)
        ImageDraw.Draw(im).polygon([(x * 2, y * 2) for x, y in pts], fill=1)
        acc ^= np.asarray(im, bool)
    return acc.sum() / 4


def main_ink(ops, roles):
    by = {}
    for op in ops:
        by[C.ink(op[1], roles)] = by.get(C.ink(op[1], roles), 0) + area(op)
    return max(by, key=by.get)


def stand_in(kind, name, tags):
    """A plain genome wearing one part, with a craft that matches the part's tags."""
    g = dict(json.loads((RIGDIR / 'founders.json').read_text(encoding='utf-8'))['console'])
    lineage = tags.get('lineage')
    craft = tags.get('craft') or next(c for c, v in RIG['crafts'].items() if lineage in (None, v['lineage']))
    lin = RIG['crafts'][craft]['lineage']
    g.update(craft=craft, tool=RIG['crafts'][craft]['tools'][0], garment=RIG['garments'][lin][0], overlay=None)
    g[kind] = name
    return g


def check_composite(label, svg, info, zones):
    """Zones, palette, one signal, mask contrast, open eyes and byte budget for one composed Resident."""
    errors = []
    for name, ops in info['layers']:
        errors += zone_errors(label, name, ops, zones)
    errors += [f'{label}: {e}' for e in QP['colour_errors'](svg)]
    signal = sum(C.P.SIGNAL.upper() in el.upper() for el in re.findall(r'<[^>]+>', svg))
    if signal != 1:
        errors.append(f'{label}: {signal} signal elements, need exactly 1')
    if len(svg.encode('utf-8')) > SVG_BUDGET:
        errors.append(f'{label}: SVG is {len(svg.encode("utf-8"))} bytes, over the 24 KB budget')
    if len(info['eyes']) != 2:
        errors.append(f'{label}: head declares {len(info["eyes"])} eyes, need exactly 2')
    mask_ops = dict(info['layers']).get('mask', [])
    if mask_ops and main_ink(mask_ops, info['roles']) == C.ink('$face', info['roles']):
        errors.append(f'{label}: mask and face share an ink')
    full = raster(svg, 256)
    bare = raster(strip(svg, ('head',), info['layers'], info['roles']), 256)
    for (ex, ey, er) in info['eyes']:
        pts = [(x, y) for x in range(ex - er, ex + er + 1) for y in range(ey - er, ey + er + 1)
               if (x - ex) ** 2 + (y - ey) ** 2 <= er * er]
        same = sum(full[y][x] == bare[y][x] for x, y in pts) / len(pts)
        if same < 0.9:
            errors.append(f'{label}: eye at {ex},{ey} is {100 - same * 100:.0f}% covered')
    return errors


def strip(svg, keep_layers, layers, roles):
    body = []
    for name, ops in layers:
        if name in keep_layers:
            body += C.emit(ops, roles)
    return svg.split('<rect')[0] + f'<rect width="1024" height="1024" fill="{C.P.BONE}"/>' + ''.join(body) + '</svg>\n'


def heaviest(kin_name):
    """Per craft, the kin's heaviest valid genome: each slot set to its heaviest option in turn, until nothing grows.
    Part strings add up independently, so this finds the true maximum without composing every combination."""
    kin = RIG['kin'][kin_name]
    out = []
    for craft, cv in RIG['crafts'].items():
        lin = cv['lineage']
        opts = {'mask': [m for m in MASKS if C.load(f'mask/{m}.{kin["face"]}')],
                'headgear': [None] + [h for h in HEADGEAR if C.load(f'headgear/{h}.{kin["crown"]}')],
                'garment': RIG['garments'][lin],
                'overlay': [None] + [o for o in items('overlay')
                                     if C.parse(C.load('overlay/' + o))[0].get('lineage') in (None, lin)],
                'collar': COLLARS, 'tool': cv['tools'], 'family': [0, 1, 2, 3]}
        g = {**BASE, 'kin': kin_name, 'craft': craft, 'tool': cv['tools'][0], 'garment': opts['garment'][0],
             'mask': opts['mask'][0], 'headgear': None, 'collar': COLLARS[0]}
        size = lambda g: len(C.compose(g)[0].encode('utf-8'))
        best, grew = size(g), True
        while grew:
            grew = False
            for slot, choices in opts.items():
                for v in choices:
                    n = size({**g, slot: v})
                    if n > best:
                        best, g, grew = n, {**g, slot: v}, True
        out.append((best, g))
    return out


def main():
    errors, table, silh, worst = [], {}, {}, (0, '')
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
            errors += check_composite(label, svg, info, zones)
        for size, hg in heaviest(kin_name):
            label = f'heaviest {kin_name}/{hg["craft"]}/{hg["mask"]}/{hg["headgear"] or "none"}/{hg["garment"]}/' \
                    f'{hg["overlay"] or "none"}/{hg["collar"]}/{hg["tool"]}/family {hg["family"]}'
            errors += check_composite(label, *C.compose(hg), zones)
            worst = max(worst, (size, label))
        g = {**BASE, 'kin': kin_name, 'mask': av['mask'][0], 'headgear': None, 'collar': 'band'}
        svg, info = C.compose(g)
        px = raster(strip(svg, ('head', 'neck', 'collar', 'garment'), info['layers'], info['roles']), 64)
        bone = px[0][0]
        silh[kin_name] = {(x, y) for y in range(64) for x in range(64) if px[y][x] != bone}
    # Every part file on its own, so parts no combination above uses (other garments, overlays, tools) are held to their zone too.
    for kind in ('head', 'garment', 'overlay', 'collar', 'tool', 'markings', 'mask', 'headgear'):
        for f in sorted((RIGDIR / 'parts' / kind).glob('*.part')):
            label = f'part {kind}/{f.stem}'
            try:
                tags, ops, eyes = C.parse(f.read_text(encoding='utf-8'))
            except Exception as e:
                errors.append(f'{label}: {e}'); continue
            errors += zone_errors(label, kind, ops, zones)
            if kind == 'head' and len(eyes) != 2:
                errors.append(f'{label}: declares {len(eyes)} eyes, need exactly 2')
            for op in ops:
                code = op[1]
                if code == 'r' and kind != 'tool':   # tools may carry the craft's signal tip; one per bust is checked below
                    errors.append(f'{label}: signal red outside the craft accent')
                elif not (code.startswith('$') or code in C.INK):
                    errors.append(f'{label}: unknown ink {code}')
            # Garments, overlays and tools are composed on their own too, so every one of them meets the
            # palette, signal, eye and 24 KB checks, not only those a founder or BASE happens to wear.
            if kind in ('garment', 'overlay', 'tool') and not any(e.startswith(label) for e in errors):
                errors += check_composite(label, *C.compose(stand_in(kind, f.stem, tags)), zones)
    founders = json.loads((RIGDIR / 'founders.json').read_text(encoding='utf-8'))
    for key, g in founders.items():
        svg, info = C.compose(g)
        errors += check_composite(f'founder {key}', svg, info, zones)
    for a, b in itertools.combinations(silh, 2):
        iou = len(silh[a] & silh[b]) / len(silh[a] | silh[b])
        if iou >= 0.9:
            errors.append(f'{a} and {b} silhouettes overlap {iou:.0%} at 64 px')
    combos = sum(len(t['mask']) * (len(t['headgear']) + 1) * len(t['collar']) for t in table.values())
    if errors:
        print('\n'.join(errors)); sys.exit(1)
    (RIGDIR / 'compat.json').write_text(json.dumps(table, indent=1) + '\n', encoding='utf-8')
    print(f'{combos} kin x mask x headgear x collar renders pass zones, eyes, signal and palette; '
          f'{len(silh)} kin silhouettes distinct at 64 px; {len(founders)} founders pass; every part file in its zone and inks; every garment, overlay and tool composed; '
          f'heaviest genome per kin and craft {worst[0]:,} of {SVG_BUDGET:,} bytes ({worst[1].split("/")[0].split()[-1]}); all SVGs within 24 KB.')


if __name__ == '__main__':
    main()
