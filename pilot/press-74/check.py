"""Run offline compatibility tests. Never execute a supplied studio archive."""
import base64, hashlib, json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
root = Path(__file__).resolve().parent
os.chdir(root)
def run(*args, cwd=root):
    subprocess.run(args, cwd=cwd, check=True)
def exact(data, name):
    if hashlib.sha256(data).hexdigest() != expected[name]:
        sys.exit('Unexpected digest for ' + name)
expected = json.loads(Path('origin.json').read_bytes())
for item in Path('press73').rglob('*'):
    if item.is_file() and '__pycache__' not in item.parts:
        exact(item.read_bytes(), item.relative_to('press73').as_posix())
run(sys.executable,'-B','-m','unittest','discover','-s','reader')
run('node','--test','projects.test.mjs','culture/culture.test.mjs', *sorted(Path('press73/server').glob('*.test.mjs')), 'forks/forks.test.mjs')
with tempfile.TemporaryDirectory() as tmp:
    dest=Path(tmp)
    stage=dest/'press73'
    shutil.copytree('press73',stage)
    res=stage/'resonance'
    chain=res/'chain'
    inputs=json.loads(Path('inputs.json').read_bytes())
    for name in ('resonance/6.bin','resonance/9.bin','resonance/43.bin','assets/852.bin','assets/trace.bin'):
        p=stage/name
        p.parent.mkdir(exist_ok=True)
        p.write_bytes(base64.b64decode(inputs[name],validate=True))
    if '--geometry' in sys.argv:
        os.environ['OPENBLAS_NUM_THREADS']='1'
        run(sys.executable,'-B','solve.py',cwd=res)
        exact((res/'room.js').read_bytes(),'resonance/room.js')
        print('Room module rebuilt from four recipes plus trace')
    score=chain/'First-duet.json'
    exact(Path('reader/First-duet.json').read_bytes(),'resonance/chain/First-duet.json')
    out=dest/'answer'
    run(sys.executable,'-B','reader/replay.py',score,'--out',out,'--answer','43','9709')
    first=(out/'take-01.wav').read_bytes()
    exact(first,'resonance/chain/First-duet.wav')
    (chain/'First-duet.wav').write_bytes(first)
    run('node','--test','counterpoint.test.mjs',cwd=chain)
    run('node','roundtrip.mjs',out)
    run('node','projects.mjs',dest/'drafts')
    run('node','rehearse.mjs',dest/'rehearsal')
