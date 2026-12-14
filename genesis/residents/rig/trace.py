#!/usr/bin/env python3
"""Trace a palette-locked part sheet panel into a flat SVG part (authoring tool, not run in CI).

Steps: refuse sheets with large off-palette areas (unless --snap-raw), snap every pixel to the inks
(signal red excluded unless --allow-signal: part sheets never carry it), smooth with a 3 px mode filter,
remove islands smaller than --island px, trace one even-odd path per ink, simplify (--tol px), then write
compact relative coordinates on the output grid.
With --align, the part is scaled and moved so the eye midpoint lands on the rig's eye line and the
neck bottom on the neck socket: alignment is done here, never trusted to the image model.

Usage: trace.py SRC OUT --box x0,y0,x1,y1 [--tol 2.2] [--island 14] [--allow-signal] [--snap-raw] [--align eyes [--eyes x1,y1,x2,y2]] [--neck-y PX]
Needs numpy, scipy, scikit-image and Pillow.
"""
import argparse, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
from skimage import measure

HERE = Path(__file__).resolve().parent
INKS = {k: v for k, v in json.loads((HERE.parents[1] / 'palette.json').read_text()).items() if k != 'note'}
NAMES, HEXES = list(INKS), list(INKS.values())
RGB = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in HEXES])
RIG = json.loads((HERE / 'rig.json').read_text())


OFF_PALETTE = 80          # RGB distance beyond which a pixel matches no ink
OFF_PALETTE_SHARE = 0.005  # share of the panel allowed to be off-palette after edge pixels are ignored


def off_palette_share(img):
    """Share of pixels far from every ink, ignoring the 2 px anti-aliased edges between inks."""
    a = np.asarray(img.convert('RGB')).astype(int)
    far = np.sqrt(((a[:, :, None, :] - RGB[None, None]) ** 2).sum(3)).min(2) > OFF_PALETTE
    return ndimage.binary_erosion(far, iterations=2).mean()


def snap(img, allow_signal=False):
    """Nearest ink, except that dark anti-aliased pixels of thin outlines stay ink instead of melting into sand.
    Signal red is never chosen unless allow_signal: part sheets are drawn without it."""
    a = np.asarray(img.convert('RGB')).astype(int)
    dist = ((a[:, :, None, :] - RGB[None, None]) ** 2).sum(3)
    if not allow_signal:
        dist[:, :, NAMES.index('signal')] = np.iinfo(dist.dtype).max
    lab = dist.argmin(2).astype(np.uint8)
    lum = a @ np.array([299, 587, 114]) // 1000
    light = np.isin(lab, [NAMES.index('bone'), NAMES.index('sand')])
    lab[light & (lum < 165)] = NAMES.index('ink')
    return lab


def despeckle(lab, island):
    """Give every island smaller than `island` px the ink that surrounds it most."""
    lab = lab.copy()
    for _ in range(3):
        changed = 0
        for k in range(len(RGB)):
            comp, n = ndimage.label(lab == k)
            if not n:
                continue
            sizes = ndimage.sum(np.ones_like(comp), comp, range(1, n + 1))
            for i in np.nonzero(sizes < island)[0] + 1:
                m = comp == i
                ring = ndimage.binary_dilation(m) & ~m
                if ring.any():
                    lab[m] = np.bincount(lab[ring], minlength=len(RGB)).argmax(); changed += 1
        if not changed:
            break
    return lab


def find_eyes(lab):
    """The two ink islands that look most like a pair of eyes: similar size, side by side, upper half."""
    comp, n = ndimage.label(lab == NAMES.index('ink'))
    h, w = lab.shape
    cands = []
    for i, sl in enumerate(ndimage.find_objects(comp), 1):
        ys, xs = sl
        bh, bw = ys.stop - ys.start, xs.stop - xs.start
        area = (comp[sl] == i).sum()
        if 0.008 * w * h > area > 0.0002 * w * h and 1.3 < bw / max(bh, 1) < 5 and ys.start < 0.75 * h:
            cands.append(((xs.start + xs.stop) / 2, (ys.start + ys.stop) / 2, area))
    best, score = None, 1e9
    for a in range(len(cands)):
        for b in range(a + 1, len(cands)):
            (x1, y1, s1), (x2, y2, s2) = cands[a], cands[b]
            dx, dy = abs(x1 - x2), abs(y1 - y2)
            if 0.12 * w < dx < 0.45 * w and dy < 0.05 * h:
                sc = dy + abs(s1 - s2) / max(s1, s2) * 20 + abs((x1 + x2) / 2 - w / 2) * 0.2
                if sc < score:
                    best, score = sorted([(x1, y1), (x2, y2)]), sc
    return best


def isolate_below_eyes(lab, eyes):
    """Keep only the worn part on a dummy head: below the eyes, not the head's sand, not ground bone
    (bone outside the dummy head's convex outline), and no thin head outlines away from the part's body."""
    h, w = lab.shape
    SAND, BONE, INKI = NAMES.index('sand'), NAMES.index('bone'), NAMES.index('ink')
    eye_r = abs(eyes[1][0] - eyes[0][0]) * 0.2
    top = int(max(eyes[0][1], eyes[1][1]) + eye_r)
    from skimage.morphology import convex_hull_image
    head = convex_hull_image(lab == SAND)          # dummy head and neck outline
    ground_bone = (lab == BONE) & ~head
    keep = (lab != SAND) & ~ground_bone
    keep[:top] = False
    # bone is plate only inside the outline of the part's own coloured pieces; elsewhere it is
    # background caught between the head and neck
    body = keep & (lab != BONE)
    if body.any():
        inside = ndimage.binary_dilation(convex_hull_image(body), iterations=2)
        keep &= ~((lab == BONE) & ~inside)
    core = ndimage.binary_opening(keep, iterations=4)
    comp, n = ndimage.label(core)
    if n:
        sizes = ndimage.sum(core, comp, range(1, n + 1))
        core = comp == (np.argmax(sizes) + 1)
    near = ndimage.binary_dilation(core, iterations=8)
    keep &= near
    return keep


def isolate_part(lab, eyes):
    """Keep only the worn part (headgear or mask) on a plain sand stand-in head: drop the head's sand, the
    ground and the stand-in's two eyes; keep sand pieces that belong to the part (a lens highlight, a
    toothpick), which are the sand islands apart from the head itself."""
    SAND, BONE, INKI = NAMES.index('sand'), NAMES.index('bone'), NAMES.index('ink')
    sand, n = ndimage.label(lab == SAND)
    head = sand == (np.argmax(ndimage.sum(lab == SAND, sand, range(1, n + 1))) + 1) if n else lab == SAND
    keep = lab != SAND
    # a sand island is part of the part (lens highlight, toothpick) only if the part's own inks edge it all round;
    # pieces of the head the part cuts off (crown above shades, neck below a bandana) touch the ground
    ground = ndimage.binary_dilation(lab == BONE, iterations=1)
    for i in range(1, n + 1):
        isl = sand == i
        if not (isl & head).any() and not (isl & ground).any():
            keep |= isl
    keep &= lab != BONE
    ink, m = ndimage.label(lab == INKI)
    for (ex, ey) in eyes:
        i = ink[int(round(ey)), int(round(ex))]
        if i:
            blob = ink == i
            if blob.sum() < 0.004 * lab.size:      # the stand-in's eye, not a frame touching it
                keep &= ~blob
    core = ndimage.binary_opening(keep, iterations=2)
    comp, k = ndimage.label(ndimage.binary_dilation(core, iterations=6))
    if k:
        sizes = ndimage.sum(core, comp, range(1, k + 1))
        keep &= comp == (np.argmax(sizes) + 1)
    return keep


def trace(lab, tol, min_area, transform, keep=None):
    order = np.argsort(-np.bincount(lab.ravel(), minlength=len(RGB)))
    paths = []
    for k in (order if keep is not None else order[1:]):
        m = np.pad(((lab == k) & (keep if keep is not None else True)).astype(float), 1)
        if not m.any():
            continue
        d = []
        for c in measure.find_contours(m, 0.5):
            c = measure.approximate_polygon(c, tol)
            pts = [transform(x - 1, y - 1) for y, x in c]
            q = [pts[0]]
            for p in pts[1:]:
                if p != q[-1]:
                    q.append(p)
            if len(q) < 3:
                continue
            area = abs(sum(q[i][0] * q[i - 1][1] - q[i - 1][0] * q[i][1] for i in range(len(q)))) / 2
            if area < min_area:
                continue
            rel = [f'M{q[0][0]} {q[0][1]}l'] + [f'{q[i][0]-q[i-1][0]} {q[i][1]-q[i-1][1]}' for i in range(1, len(q))]
            d.append(rel[0] + ' '.join(rel[1:]).replace(' -', '-') + 'z')
        if d:
            paths.append((NAMES[order[0]] if False else NAMES[k], ''.join(d)))
    return NAMES[order[0]], paths


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--box', required=True)
    ap.add_argument('--tol', type=float, default=2.2)
    ap.add_argument('--island', type=int, default=14)
    ap.add_argument('--align', choices=['eyes', 'none'], default='none')
    ap.add_argument('--eyes', default=None, help='x1,y1,x2,y2 in panel px, when auto-detection cannot see the eyes (dark faces)')
    ap.add_argument('--eye-gap', type=float, default=None, help='scale so the eyes sit this many 256-grid units apart (52 = founders)')
    ap.add_argument('--neck-y', type=float, default=None, help='neck bottom in panel px, for vertical scale')
    ap.add_argument('--isolate', choices=['none', 'below-eyes', 'part'], default='none',
                    help='keep only a worn part: below-eyes for masks on a shaded dummy head (Sheet 2); part for any '
                         'headgear or mask on a plain sand stand-in head (Sheets 31 onward)')
    ap.add_argument('--grid', type=int, default=512, help='output coordinate grid (viewBox is 1024)')
    ap.add_argument('--allow-signal', action='store_true', help='keep signal red (accent parts only)')
    ap.add_argument('--snap-raw', action='store_true', help='snap a sheet with large off-palette areas anyway')
    a = ap.parse_args()
    box = tuple(int(v) for v in a.box.split(','))
    img = Image.open(a.src).convert('RGB').crop(box)
    img = img.resize((img.width * 2, img.height * 2), Image.LANCZOS)
    share = off_palette_share(img)
    if share > OFF_PALETTE_SHARE and not a.snap_raw:
        raise SystemExit(f'{share:.1%} of the panel matches no palette ink; palette-snap the sheet first or pass --snap-raw')
    lab = snap(img, a.allow_signal)
    lab = np.asarray(Image.fromarray(lab).filter(ImageFilter.ModeFilter(3)))
    lab = despeckle(lab, a.island * 4)
    h, w = lab.shape
    unit = 1024 / a.grid
    if a.align == 'eyes':
        eyes = ([(2 * v[0], 2 * v[1]) for v in zip(*[iter([float(t) for t in a.eyes.split(',')])] * 2)]
                if a.eyes else find_eyes(lab))
        if not eyes:
            raise SystemExit('no eye pair found; pass --align none')
        mx, my = (eyes[0][0] + eyes[1][0]) / 2, (eyes[0][1] + eyes[1][1]) / 2
        ey, sy = RIG['disc']['cy'] + 3, RIG['neckSocket']['y']   # eye line y=115, neck socket y=186 (256 grid)
        if a.eye_gap:
            s = a.eye_gap * 4 / (eyes[1][0] - eyes[0][0])
        elif a.neck_y:
            s = (sy - ey) * 4 / (a.neck_y * 2 - my)
        else:
            s = 1024 / w
        tx, ty = 512 - mx * s, ey * 4 - my * s
    else:
        s, tx, ty = 1024 / w, 0, 0
    transform = lambda x, y: (round((x * s + tx) / unit) * int(unit), round((y * s + ty) / unit) * int(unit))
    keep = None
    if a.isolate in ('below-eyes', 'part'):
        if a.align != 'eyes':
            raise SystemExit(f'--isolate {a.isolate} needs --align eyes')
        keep = isolate_below_eyes(lab, eyes) if a.isolate == 'below-eyes' else isolate_part(lab, eyes)
    bg, paths = trace(lab, a.tol, 6 * unit * unit, transform, keep)
    head = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">'
    svg = (head + ('' if keep is not None else f'<rect width="1024" height="1024" fill="{INKS[bg]}"/>')
           + ''.join(f'<path fill="{INKS[n]}" stroke="{INKS[n]}" stroke-width="2" stroke-linejoin="round" fill-rule="evenodd" d="{d}"/>' for n, d in paths)
           + '</svg>\n')
    Path(a.out).write_text(svg)
    print(f'{a.out}: {len(svg.encode())} bytes, {sum(d.count("M") for _, d in paths)} contours, inks {[n for n, _ in paths]}')


if __name__ == '__main__':
    main()
