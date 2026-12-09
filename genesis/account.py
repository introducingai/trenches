"""Report actual bytes of canonical illustration inputs and fingerprint shared sources."""
import hashlib
import json
from pathlib import Path

def digest(data):
    return hashlib.sha256(data).hexdigest()

def fileset(root, paths):
    rows=[]
    for name in sorted(paths):
        data=(root/name).read_bytes()
        rows.append({'path':name,'bytes':len(data),'sha256':digest(data)})
    return rows

def fingerprint(rows):
    # Hash a canonical JSON manifest, including paths and sizes; paths always use '/'.
    return digest(json.dumps(rows,ensure_ascii=True,separators=(',',':'),sort_keys=True).encode('ascii'))

def make(root,key,edition,shared,derived=()):
    inputs=fileset(root,edition)
    output=fileset(root,derived)
    library=fileset(root,shared)
    return dict(canonical='plate.svg', studyKey=key, editionInputs=inputs,
        bytes=sum(i['bytes'] for i in inputs+output), recipeOnlyBytes=sum(i['bytes'] for i in inputs),
        countedDerived=output, shared=library, sharedBytes=sum(i['bytes'] for i in library),
        generatorSha256=fingerprint(library), editionInputSha256=fingerprint(inputs),
        hashConvention='SHA-256 over UTF-8 JSON with sorted keys, no whitespace, in path order.')
