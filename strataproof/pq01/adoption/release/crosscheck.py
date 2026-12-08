"""Independently read a testnet PQ-01 steward adoption and verify using OpenSSL 3.5."""
import argparse
import hashlib
import json
import re
import subprocess
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SCOPE = 'strata/pq-01/testnet-press/adoption/1'


def check(ok, message):
    if not ok:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def load_json(data):
    def unique(pairs):
        obj = dict(pairs)
        check(len(obj) == len(pairs), 'Duplicate JSON member')
        return obj
    return json.loads(data, object_pairs_hook=unique)


def statement_for(manifest_hash):
    return (
        'STRATA/PQ-01/STEWARD-ADOPTION/1\nintent=adopt\nrole=protocol-steward\nsuite=ML-DSA-65\n'
        f'release={SCOPE}\nchain-id=46630\nprevious-adoption=genesis\nmanifest-sha256={manifest_hash}\n'
    ).encode('ascii')


def packet():
    manifest_bytes = (HERE / 'candidate.json').read_bytes()
    manifest = load_json(manifest_bytes)
    check(manifest['schema'] == 'strata.pq01.protocol-adoption-candidate/1'
          and manifest['releaseId'] == SCOPE and manifest['chainId'] == 46630
          and manifest['previousAdoption'] is None, 'Unexpected release history or scope')
    check(manifest['authority']['role'] == 'protocol-steward'
          and manifest['authority']['suite'] == 'ML-DSA-65', 'Unexpected signer role or suite')
    records = {}
    for item in manifest['files']:
        path = Path(item['path'])
        check(not path.is_absolute() and '..' not in path.parts and str(path) not in records,
              'Unexpected evidence path')
        location = (ROOT / path).resolve()
        check(location.is_relative_to(ROOT), 'Evidence path outside the kit')
        data = location.read_bytes()
        check(digest(data) == item['sha256'], f'Evidence differs: {path}')
        records[str(path)] = data
    checks = load_json(records['pq01/adoption/conformance/local.json'])
    replay = load_json(records['pq01/adoption/conformance/robinhood.json'])
    candidate = load_json(records['pq01/adoption/benchmark/robinhood.json'])
    old = load_json(records['pq01/recurring/robinhood-comparison.json'])
    check(replay['sourceBenchmarkSha256'] == digest(records['pq01/adoption/benchmark/robinhood.json']),
          'Independent chain replay is for different benchmark bytes')
    check(checks['passed'] is True and replay['passed'] is True
          and checks['candidate']['runtimeCodeHash'] == replay['pressRuntimeKeccak256'] == manifest['pressRuntimeKeccak256']
          and candidate['press'].lower() == replay['press'].lower() == manifest['press']
          and replay['impressionIds'] == list(range(1, 9)), 'Candidate differs from conformance evidence')
    steps = {r['step']: r for r in candidate['transactions']}
    expected = ['keySetup', 'deployPress', 'open'] + [f'claim-{n}' for n in range(1, 9)]
    check(len(candidate['transactions']) == len(steps) == 11 and set(steps) == set(expected)
          and all(r['status'] == 1 for r in steps.values()), 'Incomplete mined benchmark')
    recurring = sum(steps[s]['gasUsed'] for s in expected[2:])
    check(recurring == manifest['adoptionEvidence']['candidateRecurringGas'] < old['gas']['openPlusClaims'],
          'Eight-claim recurring cost fails the gate')
    read = (HERE / 'statement.txt').read_bytes()
    expected_message = statement_for(digest(manifest_bytes))
    check(read == expected_message, 'Incorrect signed statement')
    return read


def authorize(message, checkpoint_file, pin, public_key, signature):
    field = re.search(rb'manifest-sha256=([0-9a-f]{64})\n\Z', message)
    check(field and message == statement_for(field.group(1).decode('ascii')), 'Invalid steward message pattern')
    raw = checkpoint_file.read_bytes()
    check(re.fullmatch('[a-f0-9]{64}', pin) and digest(raw) == pin, 'Untrusted authority checkpoint')
    der = subprocess.run(['openssl', 'pkey', '-pubin', '-in', str(public_key), '-outform', 'DER'],
                         capture_output=True, check=True).stdout
    check(der[:22] == bytes.fromhex('308207b2300b0609608648016503040312038207a100') and len(der) == 1974,
          'Expected a canonical ML-DSA-65 public key')
    check(load_json(raw) == dict(schema='strata.steward-checkpoint/1', releaseId=SCOPE, chainId=46630,
          role='protocol-steward', suite='ML-DSA-65', previousAdoption=None,
          statementSha256=digest(message), stewardSpkiSha256=digest(der)), 'Incorrect authority scope, key or statement')
    sig = signature.read_bytes()
    check(len(sig) == 3309, 'Malformed signature')
    with tempfile.TemporaryDirectory() as scratch:
        work = Path(scratch)
        (work / 'message').write_bytes(message)
        (work / 'sig').write_bytes(sig)
        (work / 'public.der').write_bytes(der)
        subprocess.run(['openssl', 'pkeyutl', '-verify', '-pubin', '-keyform', 'DER', '-inkey', str(work / 'public.der'),
                        '-rawin', '-sigfile', str(work / 'sig'), '-in', str(work / 'message')], check=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify', nargs=4, metavar=('CHECKPOINT', 'TRUSTED_SHA256', 'PUBLIC_PEM', 'SIGNATURE'))
    args = parser.parse_args()
    message = packet()
    if args.verify:
        cp, pin, pk, sig = args.verify
        authorize(message, Path(cp), pin, Path(pk), Path(sig))
        print('Verified protocol steward adoption', digest(message))
    else:
        print('Verified unsigned candidate and evidence', digest(message))
