from pathlib import Path
import sys,json,hashlib,base64,xml.etree.ElementTree as ET,wave
out,tide,preview=map(Path,sys.argv[1:])
rows=json.loads((out/'fixtures.json').read_text())['rows']
assert len(rows)==4000
assets={}
def embed(p,k):
 assets[k]='data:'+('audio/wav' if p.suffix=='.wav' else 'image/svg+xml')+';base64,'+base64.b64encode(p.read_bytes()).decode()
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for i in ('6p.svg','9p.svg','6s.svg','9s.svg'):
 assert digest(tide/i)+'  '+i in (tide/'expected.txt').read_text().splitlines()
 embed(tide/i,i)
modules=[]
for r in rows:
 i=r['ticket']
 for d,h in [('trenches','plan'),('residents','portrait')]:
  p=out/d/f'{i}.svg'
  assert digest(p)==r[h] and ET.parse(p).getroot().tag=='{http://www.w3.org/2000/svg}svg'
 assert digest(out/'trenches'/f'{i}.bin')==r['recipe']
 if r['archiveAudio']:
  for a in r['archiveAudio'].values():
   with wave.open(str(out/a['archive']/'carrier.wav')) as w:assert (w.getnframes(),w.getframerate(),w.getnchannels())==(49152,48000,2)
 g=r['resident']
 # Asset references stay separate. Only a fit ticket brings them together.
 r['modules']=dict(ticket=i,status='unsigned-fit-only',
  field=dict(parcel=i,recipe=f'trenches/{i}.bin',sha256=r['recipe'],form=r['trench']['form']),
  strata=dict(plan=f'trenches/{i}.svg',bust=f'residents/{i}.svg',transferable=None,listed=False),
  cutRoom=dict(craft=g['craft'],tool=g['tool'],canSubmit=False),
  archive=r['archiveAudio'])
 modules.append(r['modules'])
(out/'modules.json').write_text(json.dumps(modules,separators=(',',':')))
rows.sort(key=lambda r:([6,9,3132,43].index(r['ticket']) if r['founder'] else 4,r['ticket']))
def html(path,records):
 data=json.dumps(dict(rows=records,assets=assets),separators=(',',':')).replace('<',r'\u003c')
 path.write_text(Path(__file__).with_name('view.html').read_text().replace('DATA_HERE',data))
html(out/'index.html',rows)
for r in rows[:20]:
 for d in ('trenches','residents'):
  k=d+'/'+str(r['ticket'])+'.svg'
  embed(out/k,k)
 for a in (r['archiveAudio'] or {}).values():
  for f in ('plate.svg','carrier.wav'):
   k=a['archive']+'/'+f
   embed(out/k,k)
html(preview,rows[:20])
(out/'SHA256SUMS').write_text(''.join(digest(p)+'  '+str(p.relative_to(out))+'\n' for p in sorted(out.rglob('*')) if p.is_file() and p.name!='SHA256SUMS'))
