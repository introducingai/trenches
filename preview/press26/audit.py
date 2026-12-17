import numpy as np,json,csv,hashlib,itertools,collections,base64,io
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
p=Path('proof26')
rows=json.loads((p/'rows.json').read_text())
allrows=json.loads((Path('proof25/population.json')).read_text())
def write(name,records):
 with open(p/name,'w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(records[0]));w.writeheader();w.writerows(records)
stats=[]
for key in list(rows[0])[2:-5]:
 for value,n in collections.Counter(r[key] for r in allrows).items():
  m=sum(r[key]==value for r in rows)
  stats.append(dict(trait=key,value=value,sample_count=m,population_count=n,delta_percentage_points=round(m-n/40,2)))
write('frequency.csv',stats)
def signature(r,fields):return tuple(r[k] for k in fields.split())
for fields in ['layout span depth route','layout span depth route fracture workshop coast','family route','layout geology light']:
 print(fields,len(set(signature(r,fields) for r in rows)),len(set(signature(r,fields) for r in allrows)))
print(sorted(stats,key=lambda s:-abs(s['delta_percentage_points']))[:4])
for r in rows:
 r['sha256']=hashlib.sha256((p/f"{r['study']}.svg").read_bytes()).hexdigest()
assert len(set(r['sha256'] for r in rows))==100
thumb=np.stack([np.array(Image.open(p/f'{i}.png'),dtype=float) for i in range(1,101)])
assert len({x.tobytes() for x in thumb})==100
# Exclude the skyline. Compare both colour and normalized structure at low resolution.
rgb=thumb[:,12:,:,:].reshape(100,26,2,32,2,3).mean((2,4))
gray=rgb@np.array([.299,.587,.114])
gray=(gray-gray.mean((1,2),keepdims=True))/gray.std((1,2),keepdims=True).clip(1)
pairs=[]
for i,j in itertools.combinations(range(100),2):
 a=np.abs(rgb[i]-rgb[j]).mean()/255
 b=np.abs(gray[i]-gray[j]).mean()
 pairs.append(dict(left=i+1,right=j+1,score=round(float(a+.25*b),6),rgb=round(float(a),6),structure=round(float(b),6)))
pairs.sort(key=lambda z:z['score'])
write('distances.csv',pairs)
for r in rows:
 i=r['study'];near=next(a for a in pairs if i in [a['left'],a['right']])
 r['neighbor']=near['left']+near['right']-i
 r['matching_plan_count']=sum(signature(r,'layout span depth route')==signature(x,'layout span depth route') for x in rows)
for r,res in zip(rows,json.loads((p/'residents.json').read_text())):r.update(res)
write('studies.csv',rows)
print(pairs[:4])
print(collections.Counter(r['matching_plan_count'] for r in rows))
def uri(im):
 b=io.BytesIO();im.save(b,'WEBP',quality=89)
 return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
images=[];portraits=[];previous=[]
board=Image.new('RGB',(4080,2040),'#211b22')
hero=Image.new('RGB',(1624,1632),'#211b22')
chosen=[1,2,11,4,5,6,7,8]
for i in range(100):
 im=Image.open(p/f'{i+1}.webp')
 face=Image.open(p/f'r{i+1}.webp')
 previous.append(uri(Image.open(f'proof25/{i+1}.webp').resize((400,400))))
 for j,(src,arr) in enumerate([(face,portraits),(im,images)]):
  arr.append(uri(src.resize((512,512),Image.Resampling.LANCZOS)))
  board.paste(src.resize((200,200),Image.Resampling.LANCZOS),(2+i%10*408+j*201,2+i//10*204))
  if i+1 in chosen:
   k=chosen.index(i+1)
   hero.paste(src.resize((400,400),Image.Resampling.LANCZOS),(4+k%2*812+j*402,4+k//2*408))
board.save('Press-26.jpg',quality=95)
hero.save('Press-26-Preview.jpg',quality=95)
board.resize((1450,725)).save('/tmp/review26.jpg',quality=92)
page=Path('press26/gallery.html').read_text()
Path('Press-26.html').write_text(page.replace('/*DATA*/',json.dumps([rows,images,portraits,stats,previous])))
