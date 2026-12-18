import json,csv,itertools,numpy as np
from PIL import Image
from pathlib import Path
base=Path('proof32')
rows=list(csv.DictReader(open(base/'pairs.csv')))
pool,land=json.load(open('proof33/pool.json'))
assert len(rows)==100
for row in rows:
 a=pool[int(row['resident'])-1]
 assert row['kin']==a['kin'] and row['coat']==a['garment']
 assert next(x for x in land if x['code']==int(row['code']))['trace']==row['build']
def distance(a,b):
 x=a@np.array([.299,.587,.114]);y=b@np.array([.299,.587,.114])
 return np.abs(a-b).mean()/255+.25*np.abs((x-x.mean())/max(x.std(),1)-(y-y.mean())/max(y.std(),1)).mean()
for key,prefix,region in [('portrait','r',slice(None)),('clothing','r',slice(21,None)),('trench','',slice(6,None))]:
 data=np.stack([np.array(Image.open(base/f'{prefix}{i}.webp').resize((64,64),Image.Resampling.LANCZOS),float) for i in range(1,101)]).reshape(100,32,2,32,2,3).mean((2,4))[:,region]
 pairs=[]
 for i,j in itertools.combinations(range(100),2):
  score,flip=min((distance(data[i],data[j, :,::d]),d==-1) for d in ([1,-1] if not prefix else [1]))
  pairs.append((round(score,6),i+1,j+1,flip))
 pairs.sort()
 with open('proof33/'+key+'.csv','w') as f:
  w=csv.writer(f);w.writerow(['distance','study1','study2','mirrored']);w.writerows(pairs)
 print(key,pairs[:6])
