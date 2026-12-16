"""Read-only experiment against the original kit. These are byte tests, never final colourways."""
from pathlib import Path
import runpy
import sys
from preserve import ET, HEX, HERE, LIMIT, SIGNAL, json, near_signal, paints, require, sha256

# Only ancillary layers change. Leave mask contrast roles, face, anatomy, and red alone.
# Sample an authored material colour per role from the two SVGs.
ACCENTS = {
    'disc': {'i': '#131725', 'b': '#FAE0BE'},
    'headgear': {'b': '#FEE8CC', 's': '#D6B99A', 'i': '#181A29'},
    'tool': {'b': '#F9E3BF', 's': '#F5D6AB', 'i': '#121421', 'n': '#102343'},
    'overlay': {'s': '#D6AB87', 'i': '#0B1330', 'b': '#FFF0D5'},
    'collar': {'b': '#FFE6C4', 'i': '#152643', 's': '#E2B98F'},
    'garment': {'i': '#0A1425'}
}
EXPECTED = {
    'console': 'df7e9a532c7ed771c6d9f026953b9668221d63e80cb7445be1e77db9cd834993',
    'graft': 'ca318ed858c6dd481a1f553e20a43a9afda5a263ded21f969eed1adc6910d055',
    'avozinha': '285818f776f92ea2c6be4d5978ee10e2020b58b0c0240cd54969eef58b1152cc',
    'lobo': '7479f48486115b79ffedfa5697aea392257b8705eee02f02a0e962ef1aecc955',
}


def probe(root):
    sys.dont_write_bytecode = True
    rig = root / 'residents' / 'rig'
    sys.path.insert(0, str(rig))
    import compose as kit
    qa = runpy.run_path(str(root / 'qa' / 'palette.py'))
    masters = json.loads((HERE / 'masters.json').read_text())['drawings']
    swatches = set().union(*(m['swatches'] for m in masters.values()))
    for ink_map in ACCENTS.values():
        require('r' not in ink_map, 'signal replacement')
        for paint in ink_map.values():
            require(paint in swatches and not near_signal(paint), 'unreviewed or near-signal paint')
    founders = json.loads((rig / 'founders.json').read_text())
    require(set(founders) == set(EXPECTED), 'kit has changed')
    for key, genome in founders.items():
        baseline, info = kit.compose(genome)
        require(sha256(baseline.encode()).hexdigest() == EXPECTED[key], key + ': kit drift')
        require(not qa['colour_errors'](baseline), key + ': v2 baseline')
        # Feed a private copy of the in-memory ink table to the native layer emitter.
        # No writes to the kit, no change to its palette QA and no release assets.
        original = kit.INK
        before, after = [], []
        for layer, ops in info['layers']:
            before.extend(kit.emit(ops, info['roles']))
            try:
                kit.INK = {**original, **ACCENTS.get(layer, {})}
                after.extend(kit.emit(ops, info['roles']))
            finally:
                kit.INK = original
        raw = ''.join(before)
        require(baseline.count(raw) == 1, 'layer extraction')
        trial = baseline.replace(raw, ''.join(after))
        require(HEX.sub('#', trial) == HEX.sub('#', baseline), 'geometry changed')
        count = len(trial.encode())
        require(count == len(baseline.encode()) <= LIMIT, 'byte budget')
        xml = ET.fromstring(trial)
        values = paints(xml)
        added = values - qa['ALLOWED']
        require(added and added <= swatches, 'unexpected colours')
        require(len(values) > 10, 'missing extension')
        require(sum(SIGNAL in node.attrib.values() for node in xml.iter()) == 1, 'signal count')
        require(set(qa['colour_errors'](trial)) == {'off-palette ' + c for c in added},
                'v2 must still reject every new paint and only those paints')
        require(kit.compose(genome)[0] == baseline, 'ink state leaked')
        print(f'{key} | {count:,} B in both | {len(paints(ET.fromstring(baseline)))} to {len(values)} paints | v2 rejects trial as expected')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Pass the genesis directory of a trusted kit checkout')
    probe(Path(sys.argv[1]).resolve())
