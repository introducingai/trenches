import csv,hashlib,base64,io,json
from pathlib import Path
from PIL import Image
import xml.etree.ElementTree as ET
root=Path('proof28')
styles=dict(line.split() for line in (root/'styles.txt').read_text().splitlines())
rows=[]
hero=Image.new('RGB',(2072,2080),'#19171e')
chosen=[1,2,5,7,4,14,8,6]
for r in csv.DictReader(open('proof26/studies.csv')):
 i=r['study']; v=styles[i]
 type_={'0':'Timber','1':'Masonry','2':'Covered timber','3':'Masonry'}[v]
 if v=='1' and r['family']=='Sounding Court':type_='Direct stone stair'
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
hero.save('Press-28.jpg',quality=96)
assert len({r['portraitHash'] for r in rows})==len({r['cutHash'] for r in rows})==100
with open(root/'pairs.csv','w') as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
for row in rows:
 for key,prefix in [('face','r'),('place','')]:
  im=Image.open(root/(prefix+row['study']+'.webp'))
  b=io.BytesIO();im.resize((512,512),Image.Resampling.LANCZOS).save(b,'WEBP',quality=88)
  row[key]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
Path('Press-28.html').write_text(Path('press28/gallery.html').read_text().replace('/*ROWS*/',json.dumps(rows)))
