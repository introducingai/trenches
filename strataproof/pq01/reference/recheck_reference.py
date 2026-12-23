"""Check both public fixtures with the original checker and reproduce the reference traces."""
from importlib.metadata import version
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path

BASE = Path(__file__).resolve().parent
source = spec_from_file_location('reference_match', BASE / 'match.py')
reference = module_from_spec(source)
source.loader.exec_module(reference)


def replay():
    if (version('dilithium-py'), version('pycryptodome')) != ('1.5.1', '3.23.0'):
        raise SystemExit('Install the pinned requirements in an isolated environment.')
    for path in sorted(BASE.glob('fixture-*.json')):
        fixture = json.loads(path.read_bytes())
        public = fixture['spec']
        spec = reference.gen(public['seed'])
        if any(public[k] != spec[k] for k in ('domain', 'actions', 'publicKeys')):
            raise ValueError('The published trace or public keys differ from the generator.')
        for strategy in ('per-action', 'merkle'):
            published = reference.check(public, fixture['entries'][strategy])
            fresh = reference.check(public, reference.solve(strategy, spec))
            if fresh != published or fresh['verdict'] != 'accept':
                raise ValueError('The reproduced score differs from the published result.')
            print(json.dumps({'seed': public['seed'], 'strategy': strategy, **fresh}, sort_keys=True))


if __name__ == '__main__':
    replay()
