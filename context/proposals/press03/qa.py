from sheet import *
import hashlib,re,xml.etree.ElementTree as ET
from collections import Counter
seen=set()
shapes=set()
signals=Counter()
for row in rows:
 i=row['id']
 b=Path(f'proofs/{i}.svg').read_bytes()
 ET.fromstring(b)
 assert len(b)==row['bytes']<=24576 and hashlib.sha256(b).hexdigest()==row['sha256']
 assert len(re.findall(b'#(?:F24723|ED4729)',b,re.I))==1,i
 seen.add(row['sha256'])
 shapes.add(b.split(b'<path fill="none" stroke="#bc8965"')[0])
 for w in [32,64]:
  im=render(i,w)
  assert len(im.getcolors(w*w))>35
  if not any(r>184 and r-g>83 and r-b>90 for r,g,b in im.getdata()):signals[w]+=1
assert len(rows)==len(seen)==4000
print('unique pre-grain',len(shapes),'max',max(r['bytes'] for r in rows),'weak warm pixels',signals)
board(512,4,'Press-03.png',ids[:8])
for w in [32,64]:board(w,8,f'thumbs-{w}.png',ids[:8]+[11,108,13,42,41,77,121,82])
