"""Verify the extracted release against its complete SHA-256 inventory."""
import hashlib
import json
from pathlib import Path
root=Path(__file__).resolve().parent
entries=json.loads((root/'inventory.json').read_bytes())
for name, expected in entries.items():
    data=(root/name).read_bytes()
    if len(data)!=expected['bytes'] or hashlib.sha256(data).hexdigest()!=expected['sha256']:
        raise SystemExit('Fingerprint mismatch: '+name)
print(f'All {len(entries)} inventoried files match.')
