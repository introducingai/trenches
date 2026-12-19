"""Replay a hosted PQ-01 receipt against two externally supplied SHA-256 pins."""
import argparse
import datetime
import hashlib
import json
import platform
import re
import subprocess
from importlib.metadata import version
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

from dilithium_py.ml_dsa import ML_DSA_65


BASE = Path(__file__).resolve().parent
CONTROLLERS = ('host', 'studio', 'guest')
STRATEGIES = ['per-action', 'merkle']
CAMPAIGN = 'strata.pq01.studio.inaugural.v1'
ORIGINAL_CONTROLS = ['altered output', 'altered last action', 'wrong signer', 'dropped action']


def sibling_module(name, filename):
    source = spec_from_file_location(name, BASE / filename)
    module = module_from_spec(source)
    source.loader.exec_module(module)
    return module


reader = sibling_module('pq01_strict', 'verify.py')
reference = sibling_module('pq01_reference', 'match.py')
require = reader.require


def sha3(*parts):
    encoded = (p.encode('ascii') if isinstance(p, str) else p for p in parts)
    return hashlib.sha3_256(b''.join(encoded)).digest()


def regenerate(seed_hex):
    seed = reader.raw_hex(seed_hex, 32)
    actions = []
    sequences = dict.fromkeys(CONTROLLERS, 0)
    count = 48 + sha3('strata.pq01.hosted.length.v1/', seed)[0] % 16
    for index in range(count):
        draw = sha3('strata.pq01.hosted.action.v1/', seed, '/', str(index))
        weighted = draw[0] % 10
        controller = 'host' if weighted < 5 else 'studio' if weighted < 8 else 'guest'
        if index < len(CONTROLLERS):
            controller = CONTROLLERS[index]
        kind = 'delegate' if controller != 'guest' and draw[1] < 51 else 'issue'
        action = dict(n=index, controller=controller, seq=sequences[controller],
                      kind=kind, output=draw[2:10].hex())
        if kind == 'delegate':
            action.update(to='studio' if controller == 'host' else 'guest', qty=1 + draw[10] % 3)
        actions.append(action)
        sequences[controller] += 1
    keys = {}
    for controller in CONTROLLERS:
        key_seed = sha3('strata.pq01.hosted.key.v1/', seed, '/', controller)
        keys[controller] = ML_DSA_65.key_derive(key_seed)[0].hex()
    return dict(seed=seed_hex, domain=reader.DOMAIN, actions=actions, publicKeys=keys)


def released_bytes(value):
    # Receipt and rules were published as compact UTF-8 JSON in insertion order.
    return json.dumps(value, separators=(',', ':'), ensure_ascii=False, allow_nan=False).encode('utf-8')


def check_pin(value, claimed, expected):
    require(isinstance(expected, str) and re.fullmatch('[0-9a-f]{64}', expected), 'invalid trusted hash')
    actual = hashlib.sha256(released_bytes(value)).hexdigest()
    require(claimed == expected == actual, 'published bytes differ from the supplied hash')


def check(receipt_path, rules_path, receipt_sha256, rules_sha256):
    rules = reader.read_json(rules_path)
    declared_rules_hash = rules.pop('rulesSha256')
    check_pin(rules, declared_rules_hash, rules_sha256)
    require(rules['schema'] == 'strata.pq01.hosted-rules/1' and rules['campaign'] == CAMPAIGN,
            'wrong rules schema or campaign')
    require(rules['controllers'] == list(CONTROLLERS) and rules['strategies'] == STRATEGIES,
            'wrong rules for this reader')
    record = reader.read_json(receipt_path)
    evidence = record['evidence']
    check_pin(evidence, record['sha256'], receipt_sha256)
    require(evidence['schema'] == 'strata.pq01.hosted-receipt/1' and evidence['campaign'] == CAMPAIGN
            and evidence['rulesSha256'] == rules_sha256, 'receipt does not match the frozen campaign')
    times = [datetime.datetime.fromisoformat(evidence[name].replace('Z', '+00:00'))
             for name in ('frozenAt', 'drawnAt', 'completedAt')]
    require(all(t.utcoffset() is not None for t in times) and times[0] <= times[1] <= times[2],
            'invalid freeze, draw or completion times')
    spec = regenerate(evidence['seed'])
    require(spec == evidence['spec'], 'draw does not reproduce the supplied trace and public keys')
    for name in ('entries', 'measured'):
        require([v['strategy'] for v in evidence[name]] == STRATEGIES, 'wrong set of frozen strategies')

    measurements = []
    for entry, reported in zip(evidence['entries'], evidence['measured']):
        score = reader.verify(spec, entry)
        rejected = reader.rejected_controls(spec, entry)
        original = reference.check(spec, entry)
        require(reported['rejectedControls'] == ORIGINAL_CONTROLS and original['verdict'] == 'accept'
                and original['tamperCasesRejected'] == len(ORIGINAL_CONTROLS) and len(rejected) == 9,
                'rejection controls disagree')
        for field in ('evidenceBytes', 'mldsaVerifications'):
            require(type(reported[field]) is int and score[field] == reported[field] == original[field],
                    'independent readers disagree with the hosted score')
        measurements.append(dict(strategy=entry['strategy'], **score,
                                 pythonReferenceControlsRejected=original['tamperCasesRejected'],
                                 openSSLReaderControlsRejected=len(rejected)))
    openssl = subprocess.check_output(['openssl', 'version'], text=True).strip()
    return dict(schema='strata.pq01.crosscheck/1', receiptSha256=receipt_sha256, rulesSha256=rules_sha256,
                seed=evidence['seed'], actionTraceRegenerated=True, researchPublicKeysRegenerated=True,
                python=platform.python_version(), openssl=openssl, dilithiumPy=version('dilithium-py'),
                pycryptodome=version('pycryptodome'), measurements=measurements)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('receipt', type=Path)
    parser.add_argument('rules', type=Path)
    parser.add_argument('--receipt-sha256', required=True)
    parser.add_argument('--rules-sha256', required=True)
    args = parser.parse_args()
    try:
        result = check(args.receipt, args.rules, args.receipt_sha256, args.rules_sha256)
    except (KeyError, ValueError, TypeError, OSError, EOFError, subprocess.CalledProcessError) as error:
        parser.exit(1, f'Challenge replay failed: {error}\n')
    print(json.dumps(result, indent=2))
