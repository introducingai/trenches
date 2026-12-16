"""Independent, unsigned manufacturing fixtures. No draw or token IDs."""
import json,sys,hashlib,shutil
from pathlib import Path
from collections import Counter
kit,out=map(lambda x:Path(x).resolve(),sys.argv[1:3])
rig=kit/'residents/rig'
sys.path[:0]=[str(rig),str(kit/'parcels')]
import compose,relief
def read(p):return json.loads(p.read_text())
def put(p,x):p.write_text(json.dumps(x,sort_keys=True,separators=(',',':'))+'\n')
def sha(b):return hashlib.sha256(b).hexdigest()
R=compose.RIG
fit=read(rig/'compat.json')
founders={v['trench']:(k,v) for k,v in read(rig/'founders.json').items()}
homes=read(out/'catalogue.json')
assert [x['id'] for x in homes]==list(range(1,4001))
def order(x,label):return sha(('fit-01/'+label+'/'+str(x)).encode())
def pick(i,label,pool):return pool[int(order(i,label),16)%len(pool)]
# Balance fit coverage. These work tickets never specify the eventual pairing.
jobs=sorted(set(range(1,4001))-founders.keys(),key=lambda x:order(x,'ticket'))
crafts=list(R['crafts'])
assign=dict(zip(jobs,crafts*999,strict=True))
for d in ['residents','audio']:(out/d).mkdir()
def carrier(key):
 src=kit/'public'/key
 m=read(src/'manifest.json')
 dst=out/'audio'/key
 dst.mkdir()
 for file,h in [('plate.svg','artSha256'),('trace.bin','traceTableSha256'),('carrier.wav','wavSha256')]:
  assert sha((src/file).read_bytes())==m[h]
  shutil.copyfile(src/file,dst/file)
 shutil.copyfile(src/'manifest.json',dst/'manifest.json')
 return {'profile':m['profile'],'archive':'audio/'+key,'art':m['artSha256'],'wav':m['wavSha256']}
rows=[]
seen=set()
for home in homes:
 i=home['id']
 recipe=(out/'trenches'/f'{i}.bin').read_bytes()
 assert relief.parse(recipe)[:2]==(i,home['family'])
 audio=None
 if i in founders:
  key,g=founders[i]
  audio={'resident':carrier(key),'trench':carrier({6:'court',9:'traverse',43:'comb',3132:'trench'}[i])}
 else:
  craft=assign[i]
  c=R['crafts'][craft]
  for attempt in range(100):
   def choose(label,pool):return pick(i,str(attempt)+'/'+label,pool)
   k=choose('kin',list(fit))
   a=fit[k]
   g=dict(kin=k,craft=craft,garment=choose('garment',R['garments'][c['lineage']]),
    overlay=choose('overlay',[None,'sash' if c['lineage']=='contour' else 'straps']),
    collar=choose('collar',a['collar']),mask=choose('mask',a['mask']),
    headgear=choose('headgear',[None]+a['headgear']),tool=c['tools'][0],
    trench=i,family=home['family'],bed=home['stone'].lower(),colourway=choose('colour','ABC'),markings=None)
   if sha(compose.compose(g)[0].encode()) not in seen:break
  else:raise ValueError(i)
 assert (g['bed'],g['family'],g['trench'])==(home['stone'].lower(),home['family'],i)
 svg=compose.compose(g)[0].encode()
 assert len(svg)<=24576 and sha(svg) not in seen
 seen.add(sha(svg))
 (out/'residents'/f'{i}.svg').write_bytes(svg)
 rows.append(dict(ticket=i,founder=i in founders,trench=home,recipe=sha(recipe),recipeBytes=len(recipe),
  plan=sha((out/'trenches'/f'{i}.svg').read_bytes()),resident=g,portrait=sha(svg),portraitBytes=len(svg),archiveAudio=audio))
assert set(Counter(r['resident']['craft'] for r in rows).values())=={1000}
assert len(set(x['plan'] for x in rows))==4000
put(out/'fixtures.json',dict(status='unsigned-fit-only',catalogue=3,rows=rows))
print(len(seen),max(x['portraitBytes'] for x in rows),max(x['recipeBytes'] for x in rows))
