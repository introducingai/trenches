import numpy as np,json,csv,hashlib,itertools,collections,base64,io
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
p=Path('proof25')
rows=json.loads((p/'rows.json').read_text())
allrows=json.loads((p/'population.json').read_text())
def write(name,records):
 with open(p/name,'w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(records[0]));w.writeheader();w.writerows(records)
stats=[]
for key in list(rows[0])[2:]:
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
write('studies.csv',rows)
print(pairs[:4])
print(collections.Counter(r['matching_plan_count'] for r in rows))
def uri(im):
 b=io.BytesIO();im.save(b,'WEBP',quality=89)
 return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
portraits={}
for sheet,names in [('Lobo-Graft',['Lobo','Graft']),('Console-Vozinha',['Console','Vozinha']),('Heart-Hook',['Heart','Hook']),('Spire-Cowl',['Spire','Cowl'])]:
 im=Image.open(f'Press-14/{sheet}.png')
 for j,n in enumerate(names):
  portraits[n]=uri(im.crop((2,627*j+2,625,627*j+625)).resize((480,480),Image.Resampling.LANCZOS))
images=[]
board=Image.new('RGB',(2040,2040),'#211b22')
for i in range(100):
 im=Image.open(p/f'{i+1}.webp')
 images.append(uri(im.resize((512,512),Image.Resampling.LANCZOS)))
 board.paste(im.resize((200,200),Image.Resampling.LANCZOS),(2+i%10*204,2+i//10*204))
board.save('Press-25.jpg',quality=95)
board.resize((900,900)).save('/tmp/review25.jpg',quality=92)
page=Path('press25/gallery.html').read_text()
Path('Press-25.html').write_text(page.replace('/*DATA*/',json.dumps([rows,images,portraits,stats])))
