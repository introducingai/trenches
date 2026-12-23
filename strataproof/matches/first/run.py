"""Execute the locked first studio match and atomically record a fresh output directory."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time

sys.dont_write_bytecode=True
from compare import compare

HERE=Path(__file__).resolve().parent
SLOTS=('reference-grid','studio-refine','plane-search')
def digest(data): return sha256(data).hexdigest()
def dump(path,value): path.write_text(json.dumps(value,indent=2,ensure_ascii=False)+'\n')
def utc(): return datetime.now(timezone.utc).isoformat()
def inside(base,name):
    result=(base/name).resolve()
    if not result.is_relative_to(base.resolve()): raise ValueError('Invalid input path')
    return result

def run(corpus,out,freeze_pin,corpus_pin):
    lock=(HERE/'freeze.json').read_bytes()
    if digest(lock)!=freeze_pin: raise ValueError('Rules/entry freeze hash mismatch')
    for path,expected in json.loads(lock)['files'].items():
        if digest(inside(HERE,path).read_bytes())!=expected: raise ValueError('Changed frozen file: '+path)
    manifest=(corpus/'manifest.json').read_bytes()
    if digest(manifest)!=corpus_pin: raise ValueError('Corpus hash mismatch')
    assets=json.loads(manifest)['assets']
    if len(assets)!=3 or len({a['id'] for a in assets})!=3: raise ValueError('Expected 3 distinct assets')
    if out.exists(): raise FileExistsError(out)
    out.parent.mkdir(parents=True,exist_ok=True)
    started=utc()
    reader=HERE/'entries/reader.mjs'
    reader_bytes=reader.read_bytes()
    info={slot:{'id':slot,'role':'baseline' if i==0 else 'entrant','assets':[]} for i,slot in enumerate(SLOTS)}
    conventional={}
    measurements=[]
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        stage=Path(tmp)/'stage'
        stage.mkdir()
        for slot in SLOTS: (stage/'packets'/slot).mkdir(parents=True)
        with ThreadPoolExecutor(max_workers=2) as pool:
            for a in assets:
                asset=a['id']; w,h=a['width'],a['height']
                if not re.fullmatch('[A-Za-z0-9_-]{1,80}',asset) or type(w)!=int or type(h)!=int or not 1<=w<=128 or not 1<=h<=128: raise ValueError('Incorrect input domain')
                rgb_path=inside(corpus,a['rgb'])
                rgb=rgb_path.read_bytes()
                if len(rgb)!=w*h*3 or digest(rgb)!=a['pixelSha256']: raise ValueError('Changed RGB: '+asset)
                seed=Path(tmp)/(asset+'.seed')
                base=stage/'packets/reference-grid'/(asset+'.ssp')
                def execute(slot):
                    packet=stage/'packets'/slot/(asset+'.ssp')
                    args=['node',HERE/'entries/reference-grid.mjs',str(w),str(h),rgb_path,packet,seed] if slot=='reference-grid' else [sys.executable,HERE/'entries/entrants.py',slot,str(w),str(h),rgb_path,seed,base,packet]
                    begin=utc(); tick=time.monotonic()
                    proc=subprocess.run(args,capture_output=True,text=True,timeout=120)
                    if proc.returncode: raise RuntimeError(slot+' failed: '+proc.stderr[-1024:])
                    runtime=time.monotonic()-tick
                    stats=json.loads(proc.stdout)
                    subprocess.run(['node',HERE/'judge.mjs',packet,rgb_path,str(w),str(h)],check=True,timeout=20)
                    data=packet.read_bytes()
                    return {'id':asset,'packet':packet.relative_to(stage).as_posix(),'packetBytes':len(data),'packetSha256':digest(data),'pixelSha256':digest(rgb)}, {'id':slot,'asset':asset,'started':begin,'elapsedSeconds':round(runtime,6),**stats}
                first,stats=execute(SLOTS[0]);info[SLOTS[0]]['assets'].append(first);measurements.append(stats)
                jobs=[(slot,pool.submit(execute,slot)) for slot in SLOTS[1:]]
                for slot,job in jobs:
                    data,stats=job.result();info[slot]['assets'].append(data);measurements.append(stats)
                conventional[asset]=compare(rgb,w,h)
        for entry in info.values():
            entry['packetBytes']=sum(a['packetBytes'] for a in entry['assets'])
            entry['scoreBytes']=entry['packetBytes']+len(reader_bytes)
            entry['allPixelsExact']=True
        baseline=info[SLOTS[0]]['scoreBytes']
        eligible=[slot for slot in SLOTS[1:] if info[slot]['scoreBytes']<baseline]
        winners=[slot for slot in eligible if info[slot]['scoreBytes']==min(info[s]['scoreBytes'] for s in eligible)]
        result={'schema':'strata.studio-match/1','matchId':'studio-001','status':'completed','started':started,'finished':utc(),'freezeSha256':freeze_pin,'corpusSha256':corpus_pin,'reader':{'path':'entries/reader.mjs','bytes':len(reader_bytes),'sha256':digest(reader_bytes)},'entries':list(info.values()),'baselineScoreBytes':baseline,'eligibleIds':eligible,'winnerIds':winners,'rewardPool':0,'adoption':'unsigned','runner':'one local studio operator, two CPU entrant lanes','measurements':measurements,'conventional':conventional}
        dump(stage/'result.json',result)
        stage.rename(out)
    return result
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ('corpus','out','freeze-pin','corpus-pin'): parser.add_argument('--'+name,required=True)
    args=parser.parse_args()
    result=run(Path(args.corpus).resolve(),Path(args.out).resolve(),args.freeze_pin,args.corpus_pin)
    print(json.dumps({'scores':{e['id']:e['scoreBytes'] for e in result['entries']},'winnerIds':result['winnerIds']}))
