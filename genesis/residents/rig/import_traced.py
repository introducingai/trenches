#!/usr/bin/env python3
"""Turn a traced SVG (from trace.py) into a rig part file that compose.py and qa/compat.py read.

Usage: import_traced.py SRC.svg OUT.part [--clothing] [--tags lineage=contour ...]

Each traced path becomes one `d` cut line. With --clothing, the clothing role inks become roles so
the renderer can recolour the part per colourway: terracotta -> $body, rust -> $trim, mustard -> $inner;
ink stays ink, and bone (gaps and ground) is dropped. Without it, every ink keeps its palette letter.
Signal red is refused: it only ever arrives as the craft's separate accent part.
With --underlay INK, the part's filled silhouette is written first in that ink. Tracing treats bone as ground,
so a bone face inside a head's outline is not a shape of its own; the underlay puts it back. Small outline gaps
are closed (--close px at 1024) before the silhouette's holes are filled.
"""
import argparse, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'type'))
import palette as P

LETTER = {P.BONE: 'b', P.SAND: 's', P.INK: 'i', P.PLUM: 'p', P.NAVY: 'n', P.MINT: 'm',
          P.MUSTARD: 'u', P.TERRACOTTA: 't', P.RUST: 'k'}
CLOTHING = {P.TERRACOTTA: '$body', P.RUST: '$trim', P.MUSTARD: '$inner', P.INK: 'i'}
# Masks: ink becomes $line (sand on an ink face), plum becomes $shade (sand on a plum face) and bone becomes
# $plate, so a mask never melts into the face; bone pieces lying outside the mask's own outline (the stand-in head) are dropped.
MASK = {P.INK: '$line', P.PLUM: '$shade', P.BONE: '$plate'}


def subpaths(d):
    import re
    return re.findall(r'M[^M]*', d)


def inside(sub, box):
    import sys as _s
    _s.path.insert(0, str(HERE))
    from compose import path_points
    pts = path_points(sub)
    cx = sum(x for x, _ in pts) / len(pts) * 4; cy = sum(y for _, y in pts) / len(pts) * 4
    return box[0] <= cx <= box[2] and box[1] <= cy <= box[3]


def underlay(svg, code, close, hull=False, max_y=None):
    """The filled outer silhouette of a traced SVG as one path line, in 1024 units; cut at max_y (256 grid) if given."""
    import io, cairosvg, numpy as np
    from PIL import Image
    from scipy import ndimage
    from skimage import measure
    a = np.asarray(Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(), output_width=1024,
                                                          output_height=1024))).convert('RGBA'))
    fg = (np.abs(a[..., :3].astype(int) - [int(P.BONE[i:i + 2], 16) for i in (1, 3, 5)]).sum(2) > 24) & (a[..., 3] > 0)
    st = ndimage.generate_binary_structure(2, 1)
    m = ndimage.binary_fill_holes(ndimage.binary_closing(fg, st, iterations=close, border_value=0))
    if hull:   # orthogonal hull: filled where the outline lies on both sides across and down
        rows, cols = np.zeros_like(m), np.zeros_like(m)
        for y in np.flatnonzero(m.any(1)):
            xs = np.flatnonzero(m[y]); rows[y, xs[0]:xs[-1] + 1] = True
        for x in np.flatnonzero(m.any(0)):
            ys = np.flatnonzero(m[:, x]); cols[ys[0]:ys[-1] + 1, x] = True
        m = rows & cols
    if max_y is not None:   # a mask's fill stops above the head line, like its pieces
        m[int(max_y * 4) - 1:] = False
    m = ndimage.binary_opening(m, st, iterations=2)
    out = ''
    for c in measure.find_contours(np.pad(m, 1).astype(float), 0.5):
        if len(c) < 40:
            continue
        pts = [(int(round(x - 1)), int(round(y - 1))) for y, x in measure.approximate_polygon(c, 1.5)]
        d = f'M{pts[0][0]} {pts[0][1]}l' + ' '.join(f'{x1 - x0} {y1 - y0}' for (x0, y0), (x1, y1) in zip(pts, pts[1:])) + 'z'
        out += d
    return f'd {code} {out}' if out else None


def convert(svg, clothing, tags, under=None, close=8, hull=False, mask=False, keep_ink=False):
    lines = ['tags ' + ' '.join(tags)] if tags else []
    box = None
    if mask:
        import sys as _s
        _s.path.insert(0, str(HERE))
        from compose import path_points
        pts = [p for f, d in re.findall(r'<path fill="(#[0-9A-Fa-f]{6})"[^>]*?\sd="([^"]+)"', svg)
               if f.upper() != P.BONE.upper() for p in path_points(d)]
        box = (min(x for x, _ in pts) * 4, min(y for _, y in pts) * 4, max(x for x, _ in pts) * 4, max(y for _, y in pts) * 4)
    if under:
        limit = None
        if mask:
            from compose import RIG
            limit = RIG['zones']['head']['maxY']
        u = underlay(svg, under, close, hull, limit)
        if u:
            lines.append(u)
    for fill, d in re.findall(r'<path fill="(#[0-9A-Fa-f]{6})"[^>]*?\sd="([^"]+)"', svg):
        fill = fill.upper()
        if fill == P.SIGNAL.upper():
            raise SystemExit('signal red in a traced part; the accent is a separate part')
        if mask:
            # Pieces of the stand-in head (its neck, its bone edge) hang below the head line; a mask never does.
            from compose import path_points, RIG
            line = RIG['zones']['head']['maxY']
            d = ''.join(sp for sp in subpaths(d)
                        if max(y for _, y in path_points(sp)) <= line and (fill != P.BONE.upper() or inside(sp, box)))
            if not d:
                continue
            table = {k: v for k, v in MASK.items() if not (keep_ink and k == P.INK)}
            code = {k.upper(): v for k, v in table.items()}.get(fill) or {k.upper(): v for k, v in LETTER.items()}[fill]
            lines.append(f'd {code} {d}')
            continue
        if clothing:
            if fill == P.BONE.upper():
                continue
            if fill not in {k.upper() for k in CLOTHING}:
                raise SystemExit(f'{fill} is not a clothing role ink (terracotta, rust, mustard, ink)')
            code = {k.upper(): v for k, v in CLOTHING.items()}[fill]
        else:
            code = {k.upper(): v for k, v in LETTER.items()}[fill]
        lines.append(f'd {code} {d}')
    if not any(l.startswith('d ') for l in lines):
        raise SystemExit('no traced paths found')
    return '\n'.join(lines) + '\n'


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--clothing', action='store_true', help='map clothing inks to $body/$trim/$inner roles')
    ap.add_argument('--tags', nargs='*', default=[], help='tags the part claims, e.g. lineage=contour')
    ap.add_argument('--keep-ink', action='store_true', help='with --mask: ink stays ink (for a light plate whose ink is detail, not body)')
    ap.add_argument('--mask', action='store_true', help='mask inks: ink -> $line, plum -> $shade, bone -> $plate; drop stray bone')
    ap.add_argument('--underlay', help='write the filled silhouette first in this ink (a palette letter or role)')
    ap.add_argument('--close', type=int, default=8, help='px of outline gap to close before filling (1024 scale)')
    ap.add_argument('--hull', action='store_true', help='fill the orthogonal hull, for outlines open on one side')
    a = ap.parse_args()
    text = convert(Path(a.src).read_text(encoding='utf-8'), a.clothing, a.tags, a.underlay, a.close, a.hull, a.mask, a.keep_ink)
    Path(a.out).write_text(text, encoding='utf-8')
    print(f'{a.out}: {len(text.encode())} bytes, {text.count(chr(10) + "d ") + text.startswith("d ")} shapes')


if __name__ == '__main__':
    main()
