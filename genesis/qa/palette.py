"""Fail if a Genesis plate uses any colour outside palette.json, any translucency, gradients or
patterns, or more signal than the standard allows.

Colour checks read every colour-bearing attribute and CSS declaration and accept only `none` or a
six-digit hex value from the palette. Any other syntax fails: 3-, 4- and 8-digit hex, rgb(), rgba(),
hsl(), named colours, currentColor and url() paints.

The signal-area check rasterizes each plate with rsvg-convert and counts pixels within a small
distance of the signal ink. The trace window and the subject accent count together, against an
8% limit. Antialiased edges blend into neighbouring inks, so the count is an estimate. The
tolerance below keeps blended edges out of it.
"""
import json, re, struct, subprocess, sys, zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PALETTE = {k: v.upper() for k, v in json.loads((ROOT/'palette.json').read_text()).items() if k != 'note'}
ALLOWED = set(PALETTE.values())
SIGNAL_LIMIT = 0.08
COLOUR_PROPS = r'(?:fill|stroke|stop-color|flood-color|lighting-color|color)'
ATTR = re.compile(r'\b' + COLOUR_PROPS + r'\s*=\s*"([^"]*)"', re.I)
CSS = re.compile(r'(?<![\w-])' + COLOUR_PROPS + r'\s*:\s*([^;}"]+)', re.I)
TRANSLUCENT = re.compile(r'\b(?:opacity|fill-opacity|stroke-opacity|stop-opacity)\s*[=:]', re.I)
FORBIDDEN_ELEMENTS = re.compile(r'<(?:linearGradient|radialGradient|pattern|filter|mask|image)\b', re.I)


def colour_errors(text):
    errors = set()
    for value in ATTR.findall(text) + CSS.findall(text):
        v = value.strip()
        if v.lower() == 'none':
            continue
        if not re.fullmatch(r'#[0-9A-Fa-f]{6}', v):
            errors.add(f'colour syntax {v!r}')
        elif v.upper() not in ALLOWED:
            errors.add(f'off-palette {v.upper()}')
    if TRANSLUCENT.search(text) or re.search(r'\b(?:rgba|hsla)\s*\(', text, re.I):
        errors.add('translucency')
    if FORBIDDEN_ELEMENTS.search(text):
        errors.add('gradient, pattern, filter, mask or embedded image')
    return sorted(errors)


def png_pixels(png):
    """Decode an 8-bit RGB or RGBA PNG (what rsvg-convert writes) with the standard library."""
    pos, chunks, width = 8, [], None
    while pos < len(png):
        length, kind = struct.unpack('>I4s', png[pos:pos+8])
        data = png[pos+8:pos+8+length]
        if kind == b'IHDR':
            width, height, depth, ctype = struct.unpack('>IIBB', data[:10])
            assert depth == 8 and ctype in (2, 6), 'unexpected PNG format'
            channels = 3 if ctype == 2 else 4
        elif kind == b'IDAT':
            chunks.append(data)
        pos += 12 + length
    raw, stride, prev, rows = zlib.decompress(b''.join(chunks)), width*channels, bytearray(width*channels), []
    for y in range(height):
        f, line = raw[y*(stride+1)], bytearray(raw[y*(stride+1)+1:(y+1)*(stride+1)])
        for i in range(stride):
            a = line[i-channels] if i >= channels else 0
            b, c = prev[i], prev[i-channels] if i >= channels else 0
            if f == 1: line[i] = (line[i] + a) & 255
            elif f == 2: line[i] = (line[i] + b) & 255
            elif f == 3: line[i] = (line[i] + (a + b)//2) & 255
            elif f == 4:
                p = a + b - c; pa, pb, pc = abs(p-a), abs(p-b), abs(p-c)
                line[i] = (line[i] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        rows.append(line); prev = line
    return width, height, channels, rows


def signal_share(svg, size=256, tolerance=40):
    png = subprocess.run(['rsvg-convert', '-w', str(size), '-h', str(size), str(svg)],
                         capture_output=True, check=True).stdout
    width, height, channels, rows = png_pixels(png)
    s = tuple(int(PALETTE['signal'][i:i+2], 16) for i in (1, 3, 5))
    hits = sum(1 for row in rows for x in range(0, width*channels, channels)
               if abs(row[x]-s[0]) + abs(row[x+1]-s[1]) + abs(row[x+2]-s[2]) <= tolerance)
    return hits / (width*height)


def main():
    plates = sorted((ROOT/'public').glob('*/plate.svg'))
    bad = []
    for svg in plates:
        name = svg.parent.name
        bad += [f'{name}: {e}' for e in colour_errors(svg.read_text(encoding='utf-8'))]
        share = signal_share(svg)
        if share > SIGNAL_LIMIT:
            bad.append(f'{name}: signal covers {share:.1%}, over {SIGNAL_LIMIT:.0%}')
        print(f'{name}: signal {share:.2%}')
    if bad:
        sys.exit('\n'.join(bad))
    print(f'{len(plates)} plates use only the locked palette, with no translucency and signal within {SIGNAL_LIMIT:.0%}.')


if __name__ == '__main__':
    main()
