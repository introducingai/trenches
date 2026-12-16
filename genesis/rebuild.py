"""Regenerate canonical outputs and compare them with the release commitments, offline."""
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from account import make

ROOT=Path(__file__).resolve().parent
PUBLIC=ROOT/'public'
KEYS=('trench','console','graft','avozinha','lobo','comb','traverse','court')
PARCELS={'trench':'3132','comb':'43','traverse':'9','court':'6'}
TYPE=['type/colophon.py','type/archivo-atlas.json','type/palette.py','palette.json']
PARCEL=['parcels/'+x for x in ('render.py','relief.py','lines.py','sample.py')] + TYPE

def json_bytes(data):
    return (json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode('utf-8')

def run(root,*args):
    subprocess.run([sys.executable,*args],cwd=root,check=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})

def assemble(root,keys):
    for key in keys:
        folder=root/'public'/key
        folder.mkdir(parents=True,exist_ok=True)
        if key in PARCELS:
            code=PARCELS[key]
            recipe='parcels/recipes/'+code+'.bin'
            run(root, 'parcels/render.py', recipe, 'public/'+key)
            (folder/'points.json').unlink(missing_ok=True)
            account=make(root,key,[recipe],PARCEL)
        else:
            model=root/'residents'/key
            for f in ('plate.svg','trace.bin'):
                shutil.copyfile(model/f,folder/f)
            spec=json.loads((root/'resident-inputs.json').read_text(encoding='utf-8'))[key]
            account=make(root,key,spec['edition'],spec['shared']+TYPE,spec.get('countedDerived',[]))
        budget=512 if key in PARCELS else 8192
        if not 0<account['bytes']<=budget:
            raise ValueError(f'{key} exceeds input budget')
        (folder/'inputs.json').write_bytes(json_bytes(account))
    run(root,'carrier/build.py',*keys)

def clean_build(work):
    # Only source, recipes and the archived original identity evidence enter the renderer.
    # The reference SVGs, audio, manifests and trace tables in public/ are not copied.
    for path in ('type','parcels','residents','carrier','evidence'):
        src=ROOT/path
        excluded=['__pycache__','outputs']
        if path=='residents':
            excluded.extend(['console','graft','avozinha','lobo'])
        shutil.copytree(src,work/path,ignore=shutil.ignore_patterns(*excluded))
    for name in ('resident-inputs.json','account.py','rebuild.py','palette.json'):
        shutil.copyfile(ROOT/name,work/name)
    # inputs.json commits the v3 writer at its original relative path.
    # Execute that exact archived source in the isolated historical rebuild.
    source = (work/'evidence/catalogue-v3/render.py.txt').read_bytes()
    if hashlib.sha256(source).hexdigest() != 'd4daf95bd59c1d4f6cff3b86edbd47aa0c26fc11e05de865665fdce5764d8918':
        raise ValueError('Wrong catalogue v3 source')
    (work/'parcels/render.py').write_bytes(source)
    run(work,'residents/build.py')
    assemble(work,KEYS)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,help='also retain verified regenerated files in a new directory')
    args=parser.parse_args()
    if args.output and args.output.exists():
        raise SystemExit('Choose an unused output directory.')
    with tempfile.TemporaryDirectory() as name:
        work=Path(name)
        clean_build(work)
        for key in KEYS:
            for f in ('plate.svg','trace.bin','carrier.wav','inputs.json','manifest.json'):
                if (PUBLIC/key/f).read_bytes()!=(work/'public'/key/f).read_bytes():
                    raise SystemExit('Different bytes: '+key+'/'+f)
        if args.output:
            shutil.copytree(work/'public',args.output)
        print(f'{5*len(KEYS)} canonical files reproduced from source and edition inputs alone.')
if __name__=='__main__':
    main()
