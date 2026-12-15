#!/usr/bin/env python3
"""Compose a Resident bust from the rig, the parts library and a genome (Trait System v1).

Usage: python3 compose.py [out_dir]   builds the four founders into out_dir (default: out/).

A part file holds cut lines on the 256-unit grid:
  tags k=v ...                      classes the part claims (kin, neck, lineage, craft)
  p <ink> x,y x,y ...               filled polygon
  l <ink> <width> x,y x,y ...       stroked polyline
  c <ink> cx cy r                   filled circle
  d <ink> <path data>               traced shape: even-odd path in 1024 viewBox units (M x y, l dx dy..., z),
                                    written by import_traced.py from a traced SVG
  eye cx cy r                       an eye the face check keeps visible (heads only)
An ink is a palette letter (b s i p n m u t k r) or a role ($body $trim $inner $skin $skin2 $skin3 $face $mask $plate
$line $shade).
$mask (dark masks) is ink, or sand on a dark-faced kin; $plate (light masks) is bone, or sand on a bone-faced kin;
$line (a traced mask's ink) is sand on an ink face; $shade (its plum) is sand on a plum or navy face.
So a mask never melts into the face. The face ink is the kin's "faceInk" in rig.json when set (Spire and Hook:
bone hood underlay, dark face), otherwise its skin.
Variants are files named <item>.<class>: masks by face class, headgear by crown class, markings by kin.
A head tagged slot=neck is a traced head with its own neck: it is drawn in the neck's place (under the collar
and garment edge) and no separate neck part is drawn.
An item with no file for a class is not available to that class.
"""
import json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'type'))
import palette as P

RIG = json.loads((HERE / 'rig.json').read_text(encoding='utf-8'))
INK = {'b': P.BONE, 's': P.SAND, 'i': P.INK, 'p': P.PLUM, 'n': P.NAVY, 'm': P.MINT,
       'u': P.MUSTARD, 't': P.TERRACOTTA, 'k': P.RUST, 'r': P.SIGNAL}
S = RIG['scale']
DARK = {'i', 'p', 'n'}   # face inks a dark mask would melt into


def load(name):
    f = HERE / 'parts' / (name + '.part')
    return f.read_text(encoding='utf-8') if f.exists() else None


def parse(text):
    tags, ops, eyes = {}, [], []
    for line in text.splitlines():
        w = line.split()
        if not w:
            continue
        if w[0] == 'tags':
            tags.update(kv.split('=', 1) for kv in w[1:])
        elif w[0] == 'eye':
            eyes.append(tuple(int(v) for v in w[1:4]))
        elif w[0] == 'p':
            ops.append(('p', w[1], [tuple(int(v) for v in pt.split(',')) for pt in w[2:]]))
        elif w[0] == 'l':
            ops.append(('l', w[1], int(w[2]), [tuple(int(v) for v in pt.split(',')) for pt in w[3:]]))
        elif w[0] == 'c':
            ops.append(('c', w[1], int(w[2]), int(w[3]), int(w[4])))
        elif w[0] == 'ring':
            ops.append(('ring', w[1], int(w[2]), int(w[3]), int(w[4]), int(w[5])))
        elif w[0] == 'd':
            ops.append(('d', w[1], ' '.join(w[2:])))
        else:
            raise ValueError('unknown cut line: ' + line)
    return tags, ops, eyes


def path_points(d):
    """Every vertex of a traced path (M absolute, l relative, z), in 256-grid units."""
    import re
    pts, x, y = [], 0, 0
    for cmd, nums in re.findall(r'([MlZz])([^MlZz]*)', d):
        v = [int(n) for n in re.findall(r'-?\d+', nums)]
        if cmd == 'M':
            x, y = v[0], v[1]; pts.append((x / S, y / S)); v = v[2:]
        if cmd in 'Ml':
            for i in range(0, len(v) - 1, 2):
                x += v[i]; y += v[i + 1]; pts.append((x / S, y / S))
    return pts


def scale_ops(ops, k, cx, cy, ky=None):
    """Scale cut lines by k (and ky down, if given) about (cx, cy) in the 256 grid; traced paths are re-cut from their
    scaled vertices."""
    import re
    ky = k if ky is None else ky
    if k == 1 and ky == 1:
        return ops
    fx = lambda x: round(cx + (x - cx) * k)
    fy = lambda y: round(cy + (y - cy) * ky)
    out = []
    for op in ops:
        if op[0] == 'p':
            out.append(('p', op[1], [(fx(x), fy(y)) for x, y in op[2]]))
        elif op[0] == 'l':
            out.append(('l', op[1], max(1, round(op[2] * k)), [(fx(x), fy(y)) for x, y in op[3]]))
        elif op[0] == 'c':
            out.append(('c', op[1], fx(op[2]), fy(op[3]), max(1, round(op[4] * k))))
        elif op[0] == 'ring':
            out.append(('ring', op[1], fx(op[2]), fy(op[3]), max(1, round(op[4] * k)), max(1, round(op[5] * k))))
        elif op[0] == 'd':
            parts = []
            for sub in re.findall(r'M[^M]*', op[2]):
                pts = [(round(cx * S + (x * S - cx * S) * k), round(cy * S + (y * S - cy * S) * ky))
                       for x, y in path_points(sub)]
                rel = ' '.join(f'{b[0] - a[0]} {b[1] - a[1]}' for a, b in zip(pts, pts[1:]))
                parts.append(f'M{pts[0][0]} {pts[0][1]}' + (f'l{rel}' if rel else '') + ('z' if 'z' in sub.lower() else ''))
            out.append(('d', op[1], ''.join(parts)))
        else:
            out.append(op)
    return out


def op_ys(ops):
    for op in ops:
        if op[0] == 'p':
            yield from (y for _, y in op[2])
        elif op[0] == 'l':
            yield from (y for _, y in op[3])
        elif op[0] in ('c', 'ring'):
            yield op[3] + op[4]
        elif op[0] == 'd':
            yield from (y for _, y in path_points(op[2]))


def ink(code, roles):
    if code.startswith('$'):
        code = roles[code[1:]]
    return INK[code]


def emit(ops, roles):
    out = []
    for op in ops:
        if op[0] == 'p':
            d = 'M' + 'L'.join(f'{x*S} {y*S}' for x, y in op[2]) + 'Z'
            out.append(f'<path fill="{ink(op[1], roles)}" d="{d}"/>')
        elif op[0] == 'l':
            d = 'M' + 'L'.join(f'{x*S} {y*S}' for x, y in op[3])
            out.append(f'<path fill="none" stroke="{ink(op[1], roles)}" stroke-width="{op[2]*S}" '
                       f'stroke-linecap="round" stroke-linejoin="round" d="{d}"/>')
        elif op[0] == 'c':
            out.append(f'<circle fill="{ink(op[1], roles)}" cx="{op[2]*S}" cy="{op[3]*S}" r="{op[4]*S}"/>')
        elif op[0] == 'ring':
            out.append(f'<circle fill="none" stroke="{ink(op[1], roles)}" stroke-width="{op[2]*S}" '
                       f'cx="{op[3]*S}" cy="{op[4]*S}" r="{op[5]*S}"/>')
        elif op[0] == 'd':
            c = ink(op[1], roles)
            out.append(f'<path fill="{c}" stroke="{c}" stroke-width="2" stroke-linejoin="round" '
                       f'fill-rule="evenodd" d="{op[2]}"/>')
    return out


def disc_lines(family, trench, colours):
    """The disc linework grammar: the paired Trench's family decides the figure."""
    d = RIG['disc']; cx, cy, R = d['cx'], d['cy'], d['r'] - 8
    a, b = colours
    ops, v = [], trench % 3
    if family == 'rings':
        for k, r in enumerate((R, R - 14 - 2 * v, R - 34 - 2 * v)):
            ops.append(('ring', a if k % 2 == 0 else b, 1, cx, cy, r))
        import math
        for i in range(0, 360, 8):
            t = math.radians(i); r0 = R - (6 if i % 40 == 0 else 3)
            ops.append(('l', 'b', 1, [(round(cx + r0 * math.cos(t)), round(cy + r0 * math.sin(t))),
                                      (round(cx + R * math.cos(t)), round(cy + R * math.sin(t)))]))
        ops.append(('l', b, 1, [(cx - R, cy), (cx + R, cy)]))
    elif family == 'squares':
        for k, h in enumerate((70 - 4 * v, 50 - 4 * v, 30)):
            pts = [(cx - h, cy - h), (cx + h, cy - h), (cx + h, cy + h), (cx - h, cy + h), (cx - h, cy - h)]
            ops.append(('l', a if k % 2 == 0 else b, 1, pts))
        h = 74
        ops.append(('l', b, 1, [(cx, cy - h - 18), (cx + h + 18, cy), (cx, cy + h + 18), (cx - h - 18, cy), (cx, cy - h - 18)]))
    elif family == 'tines':
        step = 12 + 2 * v
        for x in range(cx - R + 10, cx + R - 8, step):
            half = int((R * R - (x - cx) ** 2) ** 0.5) - 6
            if half > 8:
                ops.append(('l', a, 1, [(x, cy - min(half, 60)), (x, cy + min(half, 60))]))
        ops.append(('l', b, 1, [(cx - R + 6, cy - 60), (cx + R - 6, cy - 60)]))
        ops.append(('l', b, 1, [(cx - R + 6, cy + 60), (cx + R - 6, cy + 60)]))
    elif family == 'fractured':
        seed = trench * 2654435761 % 2**32
        pts = []
        while len(pts) < 16:
            seed = (seed * 1103515245 + 12345) % 2**31
            x = cx - R + seed % (2 * R)
            seed = (seed * 1103515245 + 12345) % 2**31
            y = cy - R + seed % (2 * R)
            if (x - cx) ** 2 + (y - cy) ** 2 < (R - 4) ** 2:
                pts.append((x, y))
        for i in range(0, 15):
            ops.append(('l', a if i % 3 else b, 1, [pts[i], pts[(i * 5 + 3) % 16]]))
    return ops


def compose(g):
    kin = RIG['kin'][g['kin']]
    craft = RIG['crafts'][g['craft']]
    cw = RIG['colourways'][g['bed']]
    body, trim, inner = cw[g['colourway']]
    face = kin.get('faceInk', kin['skin'])   # the ink a mask sits on; differs from skin where a hood is the underlay
    roles = {'body': body, 'trim': trim, 'inner': inner,
             'skin': kin['skin'], 'skin2': kin['skin2'], 'skin3': kin['skin3'],
             'face': face,
             'mask': 's' if face in DARK else 'i', 'plate': 's' if face == 'b' else 'b',
             'line': 's' if face == 'i' else 'i', 'shade': 's' if face in ('p', 'n') else 'p'}
    layers, eyes, used = [], [], {}
    he = parse(load('head/' + g['kin']) or '')[2]
    gap = (abs(he[1][0] - he[0][0]), ((he[0][0] + he[1][0]) / 2, he[0][1])) if len(he) == 2 else None

    def add(layer, name):
        if not name:
            return
        text = load(name)
        if text is None:
            raise LookupError(f'{name} has no drawing for this kin')
        tags, ops, e = parse(text)
        for k in ('kin', 'neck', 'lineage', 'craft'):
            if k == 'neck' and tags.get('slot') == 'neck':
                continue
            want = {'kin': g['kin'], 'neck': kin['neck'], 'lineage': craft['lineage'], 'craft': g['craft']}[k]
            if k in tags and tags[k] != want:
                raise LookupError(f'{name} is tagged {k}={tags[k]}, not {want}')
        if layer == 'mask' and gap:
            # A mask is drawn for one eye gap (rig.json fitGap, default 46); scale it about the eyes to the wearer's.
            # A face grows wider, not longer: when a mask grows, its height stops at the head line.
            k = gap[0] / RIG['fitGap'].get(name.split('/', 1)[1], 46)
            (cx, cy), low = gap[1], max(y for y in op_ys(ops))
            ky = min(k, max(1, (RIG['zones']['head']['maxY'] - cy) / (low - cy))) if low > cy else k
            ops = scale_ops(ops, k, cx, cy, ky)
        eyes.extend(e)
        used[layer] = name
        layers.append((layer, ops))

    d = RIG['disc']
    family = RIG['families'][str(g['family'])]
    layers.append(('disc', [('c', 'i', d['cx'], d['cy'], d['r'])] + disc_lines(family, g['trench'], cw['disc'])))
    add('garment', 'garment/' + g['garment'])
    add('overlay', g.get('overlay') and 'overlay/' + g['overlay'])
    head_text = load('head/' + g['kin']) or ''
    whole = 'slot=neck' in head_text.split('\n', 1)[0]
    if whole:
        add('head', 'head/' + g['kin'])
    else:
        add('neck', 'neck/' + kin['neck'])
    add('collar', g.get('collar') and 'collar/' + g['collar'])
    if not whole:
        add('head', 'head/' + g['kin'])
    add('markings', g.get('markings') and f"markings/{g['markings']}.{g['kin']}")
    add('mask', g.get('mask') and f"mask/{g['mask']}.{kin['face']}")
    add('headgear', g.get('headgear') and f"headgear/{g['headgear']}.{kin['crown']}")
    add('tool', 'tool/' + g['tool'])
    add('accent', craft['accent'] and 'accent/' + craft['accent'])
    body_svg = []
    for _, ops in layers:
        body_svg += emit(ops, roles)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">'
           f'<rect width="1024" height="1024" fill="{P.BONE}"/>' + ''.join(body_svg) + '</svg>\n')
    return svg, {'eyes': eyes, 'layers': layers, 'roles': roles, 'family': family}


def attributes(g):
    craft = RIG['crafts'][g['craft']]
    out = {'Kin': g['kin'].title(), 'Lineage': craft['lineage'].title(), 'Craft': g['craft'].title(),
           'Garment': g['garment'], 'Collar': g.get('collar') or 'None', 'Mask': g.get('mask') or 'None',
           'Headgear': g.get('headgear') or 'None', 'Tool': g['tool'], 'Markings': g.get('markings') or 'None',
           'Disc': RIG['families'][str(g['family'])].title(),
           'Colourway': f"{g['bed'].title()} {g['colourway']}", 'Home Trench': f"#{g['trench']:04d}"}
    return out


if __name__ == '__main__':
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / 'out'
    out.mkdir(parents=True, exist_ok=True)
    founders = json.loads((HERE / 'founders.json').read_text(encoding='utf-8'))
    for key, g in founders.items():
        svg, _ = compose(g)
        (out / f'{key}.svg').write_text(svg, encoding='utf-8')
        (out / f'{key}.json').write_text(json.dumps({'name': g['name'], 'attributes': attributes(g)}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        print(f'{key}: {len(svg.encode())} SVG bytes')
