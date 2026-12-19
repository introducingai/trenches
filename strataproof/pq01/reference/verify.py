"""Replay a public PQ-01 reference/hosted evidence object using OpenSSL 3.5+.

This reader implements the two frozen strategies and verifies canonical paths and
exact trace coverage. Public fixture keys carry no edition or release authority.
"""
import argparse
import copy
from functools import lru_cache
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile


DOMAIN = 'strata.pq-01.research.v0'
SPKI = bytes.fromhex('308207b2300b0609608648016503040312038207a100')


def require(condition, explanation):
    if not condition:
        raise ValueError(explanation)


def raw_hex(value, length):
    require(isinstance(value, str) and len(value) == length * 2 and
            re.fullmatch('[0-9a-f]+', value) is not None, 'invalid lowercase hexadecimal encoding')
    return bytes.fromhex(value)


def unique_object(items):
    result = {}
    for key, value in items:
        require(key not in result, 'duplicate JSON key')
        result[key] = value
    return result


def read_json(path):
    return json.loads(path.read_bytes(), object_pairs_hook=unique_object)


def integer(value):
    return type(value) is int and 0 <= value <= 65535


def canonical_paths(actions):
    if not actions:
        return None, []
    leaves = [hashlib.sha3_256(b'\x00leaf' + DOMAIN.encode() + json.dumps(
        action, separators=(',', ':'), sort_keys=True).encode()).digest() for action in actions]
    levels = [leaves]
    while len(levels[-1]) > 1:
        row = levels[-1]
        padded = row + row[-1:] if len(row) % 2 else row
        levels.append([hashlib.sha3_256(b'\x01node' + left + right).digest()
                       for left, right in zip(padded[::2], padded[1::2])])
    paths = []
    for index in range(len(actions)):
        siblings = []
        for row in levels[:-1]:
            siblings.append(row[min(index ^ 1, len(row) - 1)].hex())
            index //= 2
        paths.append(siblings)
    return levels[-1][0], paths


@lru_cache(maxsize=320)
def signature_valid(public_key, root, signature):
    # The published protocol signs the 32-byte root directly, using empty ML-DSA context.
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp)
        for name, data in [('key.der', SPKI + public_key), ('root', root), ('sig', signature)]:
            (base / name).write_bytes(data)
        result = subprocess.run(['openssl', 'pkeyutl', '-verify', '-rawin', '-pubin',
                                 '-keyform', 'DER', '-inkey', 'key.der', '-in', 'root',
                                 '-sigfile', 'sig'], cwd=base, capture_output=True, check=False)
        return result.returncode == 0


def verify(spec, entry):
    require(spec['domain'] == DOMAIN, 'wrong research domain')
    require(entry['problem'] == 'PQ-01', 'wrong problem')
    strategy = entry['strategy']
    require(strategy in ('merkle', 'per-action'), 'unknown frozen strategy')
    keys = {c: raw_hex(v, 1952) for c, v in spec['publicKeys'].items()}
    require(len(set(keys.values())) == len(keys), 'controller keys must be distinct')
    acts = spec['actions']
    require(1 <= len(acts) <= 256, 'out-of-profile action count')
    sequences = dict.fromkeys(keys, 0)
    for i, a in enumerate(acts):
        controller = a['controller']
        require(integer(a['n']) and a['n'] == i and controller in keys, 'invalid number or controller')
        require(integer(a['seq']) and a['seq'] == sequences[controller], 'invalid per-controller sequence')
        sequences[controller] += 1
        expected_fields = {'n', 'controller', 'seq', 'kind', 'output'}
        if a['kind'] == 'delegate':
            expected_fields |= {'to', 'qty'}
            require(a['to'] in keys and a['to'] != controller and integer(a['qty']) and a['qty'] > 0,
                    'invalid delegation record')
        else:
            require(a['kind'] == 'issue', 'unknown action type')
        require(set(a) == expected_fields, 'unexpected action fields')
        raw_hex(a['output'], 8)

    groups = ({c: [a for a in acts if a['controller'] == c] for c in keys} if strategy == 'merkle'
              else {a['n']: [a] for a in acts})
    expected = {k: v for k, v in groups.items() if v}
    require(isinstance(entry['batches'], list) and len(entry['batches']) == len(expected),
            'incorrect batch count')
    verified = 0
    evidence_bytes = 0
    for batch in entry['batches']:
        items = batch['items']
        require(isinstance(items, list) and items, 'empty batch')
        group = batch['signer'] if strategy == 'merkle' else items[0]['n']
        require(group in expected, 'unrecognized or repeated batch')
        actions = expected.pop(group)
        require(batch['signer'] == actions[0]['controller'] and len(items) == len(actions),
                'incorrect signer or number of actions')
        root, paths = canonical_paths(actions)
        require(raw_hex(batch['root'], 32) == root, 'root does not bind the expected actions')
        require(signature_valid(keys[batch['signer']], root, raw_hex(batch['sig'], 3309)),
                'OpenSSL rejected signature')
        verified += 1
        evidence_bytes += 3309 + 32 + 1
        for index, (item, action, path) in enumerate(zip(items, actions, paths)):
            position = item.get('index', 0)
            require(integer(item['n']) and item['n'] == action['n'] and integer(position) and position == index,
                    'incorrect item reference')
            require(item['path'] == path, 'incorrect canonical membership path')
            evidence_bytes += 2 + 32 * len(path)
    require(not expected, 'missing batch')
    return {'actions': len(acts), 'mldsaVerifications': verified, 'evidenceBytes': evidence_bytes}


def rejected_controls(spec, entry):
    rejected = []
    for label in ('modified output', 'modified sequence', 'wrong signer', 'missing action',
                  'duplicate action', 'signature bit change', 'wrong domain', 'noncanonical index',
                  'different path'):
        s, e = copy.deepcopy(spec), copy.deepcopy(entry)
        batch = e['batches'][0]
        item = batch['items'][0]
        if label == 'modified output':
            old = s['actions'][0]['output']
            s['actions'][0]['output'] = ('0' if old[0] != '0' else '1') + old[1:]
        elif label == 'modified sequence':
            s['actions'][-1]['seq'] += 1
        elif label == 'wrong signer':
            batch['signer'] = next(c for c in s['publicKeys'] if c != batch['signer'])
        elif label == 'missing action':
            e['batches'][-1]['items'].pop()
        elif label == 'duplicate action':
            batch['items'].append(item)
        elif label == 'signature bit change':
            sig = bytearray.fromhex(batch['sig']); sig[0] ^= 1; batch['sig'] = sig.hex()
        elif label == 'wrong domain':
            s['domain'] += '.other'
        elif label == 'noncanonical index':
            item['index'] = -1
        else:
            item['path'] = item['path'] + ['00' * 32]
        try:
            verify(s, e)
        except ValueError:
            rejected.append(label)
        else:
            raise ValueError('accepted negative control: ' + label)
    return rejected


def replay(path):
    packet = read_json(path)
    entries = packet['entries']
    if isinstance(entries, list):
        entries = {entry['strategy']: entry for entry in entries}
    require(set(entries) == {'per-action', 'merkle'}, 'expected both strategies')
    output = {}
    for strategy, entry in entries.items():
        require(entry['strategy'] == strategy, 'mislabeled submission')
        score = verify(packet['spec'], entry)
        score['rejectedControls'] = rejected_controls(packet['spec'], entry)
        output[strategy] = score
    return {'fileSha256': hashlib.sha256(path.read_bytes()).hexdigest(), 'strategies': output}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('packet', nargs='*', type=Path)
    args = parser.parse_args()
    for path in args.packet or sorted(Path(__file__).resolve().parent.glob('fixture-*.json')):
        print(json.dumps({'file': path.name, **replay(path)}, sort_keys=True))
