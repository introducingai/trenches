import csv,hashlib,base64,io,json
from pathlib import Path
from PIL import Image
import xml.etree.ElementTree as ET
root=Path('proof31')
styles=dict(line.split() for line in (root/'styles.txt').read_text().splitlines())
rows=[]
hero=Image.new('RGB',(2072,2080),'#19171e')
chosen=[3,2,5,19,4,11,13,27]
for r in csv.DictReader(open('proof26/studies.csv')):
 i=r['study']; v=styles[i]
 type_=v

 row={k:r[k] for k in ['study','resident','kin','craft','coat','family','code']}
 row['build']=type_
 for j,prefix in enumerate(['r','']):
  f=root/(prefix+i+'.svg')
  ET.parse(f)
  row[['portraitHash','cutHash'][j]]=hashlib.sha256(f.read_bytes()).hexdigest()
  im=Image.open(f.with_suffix('.webp'))
  if int(i) in chosen:
   k=chosen.index(int(i))
   hero.paste(im.resize((512,512),Image.Resampling.LANCZOS),(5+k%2*1040+j*514,4+k//2*520))
 rows.append(row)
hero.save('Press-31.jpg',quality=96)
assert len({r['portraitHash'] for r in rows})==len({r['cutHash'] for r in rows})==100
with open(root/'pairs.csv','w') as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
for row in rows:
 b=io.BytesIO();Image.open('proof30/'+row['study']+'.webp').resize((512,512)).save(b,'WEBP',quality=88)
 row['before']='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
 for key,prefix in [('face','r'),('place','')]:
  im=Image.open(root/(prefix+row['study']+'.webp'))
  b=io.BytesIO();im.resize((512,512),Image.Resampling.LANCZOS).save(b,'WEBP',quality=88)
  row[key]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
Path('Press-31.html').write_text(Path('press31/gallery.html').read_text().replace('/*ROWS*/',json.dumps(rows)))
old=list(csv.DictReader(open('proof30/pairs.csv')))
assert len(old)==len(rows)==100
for a,b in zip(old,rows):
 assert all(a[k]==b[k] for k in ['study','resident','kin','portraitHash','code'])
 assert (a['cutHash']==b['cutHash'])==(b['build']=='Uninhabited')
compare=Image.new('RGB',(1548,2328),'#19171d')
for j,i in enumerate([3,13,8]):
 for k,v in enumerate([30,31]):
  compare.paste(Image.open(f'proof{v}/{i}.webp').resize((768,768),Image.Resampling.LANCZOS),(k*776+2,j*776+4))
compare.save('Press-31-Compare.jpg',quality=96)
