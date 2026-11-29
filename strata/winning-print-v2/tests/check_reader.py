"""Run the unchanged independent press. --emit passes exact bytes to the Solidity check."""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFINITION = ROOT / 'spec/Winning-Print-Press-V2.txt'
READER = ROOT / 'readers/winning_press.py'
VECTORS = ROOT / 'vectors'
DEFINITION_SHA = '4a3ccc9612f16d143efa5003418f2a522145779ee016e7f12e564e03f5b5488a'
READER_SHA = '85c675537991ea03273c582533ab88b7c93108ebb31bd013925382de657936b9'
CORPUS_SHA = '2c26e76b3ad88e3ce7a22a6762f37bebad28cd7b5dbbd0ec76d2096c81cda71e'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def run():
    assert digest(READER.read_bytes()) == READER_SHA
    assert digest(DEFINITION.read_bytes()) == DEFINITION_SHA
    original = (VECTORS / 'original-110.json').read_bytes()
    assert digest(original) == CORPUS_SHA
    cases = json.loads(original) + json.loads((VECTORS / 'probes-2.json').read_text())
    assert len(cases) == 112 and len({case['name'] for case in cases}) == 112
    legacy = json.loads((VECTORS / 'legacy-v3.json').read_text())
    challenge = json.loads((ROOT / 'spec/captionist-challenge.json').read_text())

    module_spec = importlib.util.spec_from_file_location('reviewer_winning_press', READER)
    press = importlib.util.module_from_spec(module_spec)
    module_spec.loader.exec_module(press)
    _, _, table = press.load_definition(DEFINITION)
    selectors = {}
    for name in ('InvalidRecipe', 'UnknownInkOrCut'):
        signature = f'{name}()'.encode('ascii')
        selectors[name] = '0x' + press.keccak.new(digest_bits=256, data=signature).hexdigest()[:8]
    assert selectors == {'InvalidRecipe': '0x7b776f4c', 'UnknownInkOrCut': '0x41d99922'}

    # The review also asked about a bad tag together with block zero. Keep
    # this exploratory diagnostic separate from the two published corpus additions.
    try:
        press.render(bytes.fromhex('020002080000000014140307001400320141'), table)
    except press.InvalidRecipe:
        pass
    else:
        raise AssertionError('invalid tag with block zero must yield InvalidRecipe')

    outcomes = []
    for row in cases:
        try:
            data = press.render(bytes.fromhex(row['recipe'][2:]), table)
        except press.PressError as exc:
            name = type(exc).__name__
            assert row.get('error') == name, (row['name'], name)
            outcomes.append({'name': row['name'], 'error': selectors[name]})
        else:
            assert 'error' not in row, row['name']
            assert row['sectionBytes'] == len(data), row['name']
            assert row['sectionSha256'] == '0x' + digest(data), row['name']
            if row['name'] == 'captionist-0852':
                assert row['recipe'] == challenge['recipe'] == legacy['layer']['recipe']
                assert row['sectionSha256'] == legacy['layer']['sectionSha256']
                assert data == (VECTORS / legacy['sectionFile']).read_bytes()
            if row['name'] == 'literal-placeholder-names':
                assert data.count(b'>{x}{ink}</text>') == 1
            outcomes.append({'name': row['name'], 'svg': data.decode('ascii')})
    return outcomes


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--emit', action='store_true')
    args = parser.parse_args()
    results = run()
    if args.emit:
        print(json.dumps(results, separators=(',', ':')))
    else:
        successes = sum('svg' in result for result in results)
        print(f'Independent reader matches {len(results)} fixtures ({successes} SVGs and {len(results) - successes} errors).')
