import sys,hashlib,xml.etree.ElementTree as ET
from pathlib import Path
root=Path(sys.argv[1])
seen=set()
for id in range(1,4001):
 p=root/f'{id}.svg'
 data=p.read_bytes()
 svg=ET.fromstring(data)
 ids={e.attrib.get('id') for e in svg.iter()}
 assert 'measured' in ids and 'section' not in ids
 for node in svg.iter():
  link=node.get('{http://www.w3.org/1999/xlink}href')
  if link:assert link.startswith('#') and link[1:] in ids
 h=hashlib.sha256(data).hexdigest()
 assert h not in seen
 seen.add(h)
 print(h,'',p.name)
