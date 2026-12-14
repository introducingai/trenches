#!/usr/bin/env python3
"""Turn a traced SVG (from trace.py) into a rig part file that compose.py and qa/compat.py read.

Usage: import_traced.py SRC.svg OUT.part [--clothing] [--tags lineage=contour ...]

Each traced path becomes one `d` cut line. With --clothing, the clothing role inks become roles so
the renderer can recolour the part per colourway: terracotta -> $body, rust -> $trim, mustard -> $inner;
ink stays ink, and bone (gaps and ground) is dropped. Without it, every ink keeps its palette letter.
Signal red is refused: it only ever arrives as the craft's separate accent part.
"""
import argparse, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'type'))
import palette as P

LETTER = {P.BONE: 'b', P.SAND: 's', P.INK: 'i', P.PLUM: 'p', P.NAVY: 'n', P.MINT: 'm',
          P.MUSTARD: 'u', P.TERRACOTTA: 't', P.RUST: 'k'}
CLOTHING = {P.TERRACOTTA: '$body', P.RUST: '$trim', P.MUSTARD: '$inner', P.INK: 'i'}


def convert(svg, clothing, tags):
    lines = ['tags ' + ' '.join(tags)] if tags else []
    for fill, d in re.findall(r'<path fill="(#[0-9A-Fa-f]{6})"[^>]*?\sd="([^"]+)"', svg):
        fill = fill.upper()
        if fill == P.SIGNAL.upper():
            raise SystemExit('signal red in a traced part; the accent is a separate part')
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
    a = ap.parse_args()
    text = convert(Path(a.src).read_text(encoding='utf-8'), a.clothing, a.tags)
    Path(a.out).write_text(text, encoding='utf-8')
    print(f'{a.out}: {len(text.encode())} bytes, {text.count(chr(10) + "d ") + text.startswith("d ")} shapes')


if __name__ == '__main__':
    main()
