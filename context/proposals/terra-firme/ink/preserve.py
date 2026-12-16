"""Check the full-colour drawing sources. This is independent of the v2 fit fixtures."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import json
import re
import xml.etree.ElementTree as ET

HERE = Path(__file__).resolve().parent
HEX = re.compile(r"#[0-9a-fA-F]{6}")
SIGNAL = "#F24723"
LIMIT = 24 * 1024


def require(ok, message):
    if not ok:
        raise ValueError(message)


def near_signal(paint):
    return sum(abs(int(paint[i:i+2], 16) - int(SIGNAL[i:i+2], 16)) for i in (1, 3, 5)) <= 40


def paints(root):
    return {value.upper() for node in root.iter() for key, value in node.attrib.items()
            if key in ('fill', 'stroke') and value != 'none'}


def inspect(data, record):
    # These archives are immutable. A revised drawing needs its own entry in review.
    require(sha256(data).hexdigest() == record['sha256'], 'master changed')
    svg = ET.fromstring(data)
    require(svg.attrib['viewBox'] == '0 0 627 627', 'registration changed')
    colours = paints(svg)
    require(all(HEX.fullmatch(c) for c in colours), 'unexpected paint')
    require(sorted(colours) == record['swatches'], 'swatch list changed')
    require(SIGNAL not in colours, 'the sources are unsigned')
    ids = [node.attrib['id'] for node in svg.iter() if 'id' in node.attrib]
    require(len(set(ids)) == len(ids), 'duplicate id')
    for node in svg.iter():
        for key, ref in node.attrib.items():
            if key.split('}')[-1] == 'href':
                require(ref.startswith('#') and ref[1:] in ids, 'unresolved shape')
    group = svg.find(".//*[@id='" + record['detail'] + "']")
    require(group is not None, 'missing face')
    return len(colours), len(paints(group)), sorted(c for c in colours if near_signal(c))


def main():
    args = ArgumentParser()
    args.add_argument('--plates', type=Path, help='Directory with all four #103 WebP plates')
    args.add_argument('--legacy', action='store_true', help='Compare local v2 diagnostics from proof.mjs')
    opts = args.parse_args()
    manifest = json.loads((HERE / 'masters.json').read_text())
    for name, record in manifest['drawings'].items():
        data = (HERE / name).read_bytes()
        count, face, alert = inspect(data, record)
        print(f'{name} | {len(data):,} B | {count} paints | {face} in {record["detail"]}')
        if alert:
            print('  Review proximity to red before placing a craft signal:', ', '.join(alert))
        if len(data) > LIMIT:
            print('  Over the composed SVG budget. Retain the original and optimise a derivative.')
        if opts.legacy:
            v2 = (HERE / name.replace('.svg','-v2.svg')).read_bytes()
            strip = lambda s: HEX.sub('#', s.decode())
            require(strip(data) == strip(v2), 'v2 paths changed')
            v = ET.fromstring(v2)
            group = v.find(".//*[@id='" + record['detail'] + "']")
            print(f'  v2 | {len(v2):,} B | {len(paints(v))} paints | {len(paints(group))} in {record["detail"]}')
    if opts.plates:
        for name, digest in manifest['plates'].items():
            require(sha256((opts.plates / name).read_bytes()).hexdigest() == digest, name + ' changed')
        print('Four original boards verified, covering eight pairs.')


if __name__ == '__main__':
    main()
