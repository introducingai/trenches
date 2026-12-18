exec(open('press33/pixels.py').read().split('import numpy')[0])
from collections import Counter,defaultdict
import base64,csv,zipfile
a,b=json.load(open('proof33/pool.json'))
rows=list(csv.DictReader(open('proof32/pairs.csv')))
groups=defaultdict(list);records=defaultdict(list)
for i,record in enumerate(a,1):
 if i in [6,9,43,3132]:continue
 x=Path(f'proof33/{i}.svg').read_text()
 assert 'stroke="#bc8965"' in x.rsplit('<path',1)[1]
 groups[x.split('<g id="neck">')[1].rsplit('<path',1)[0]].append(i)
 records[tuple(v for k,v in record.items() if k!='trench')].append(i)
clashes=[(k,*v)for k,d in [('Same visible figure markup',groups),('Same traits except trench',records)] for v in d.values() if len(v)>1]
assert len(clashes)==7
def csvout(name,rows):
 with open('proof33/'+name+'.csv','w')as f:csv.writer(f).writerows(rows)
csvout('priority',[['reason','resident1','resident2'],*clashes])
freq=[['collection','field','value','count','share_percent']]
for name,data,fields in [('Resident',a,'kin craft garment collar colourway mask markings headgear overlay tool'),('Trench',b,'trace family state style')]:
 for k in fields.split():
  for v,n in Counter(str(x[k])for x in data).items():freq.append([name,k,v,n,round(n/40,3)])
csvout('counts',freq)
def img(i):
 im=render(i,512) if isinstance(i,int) else Image.open('proof32/'+i+'.webp').resize((512,512),Image.Resampling.LANCZOS)
 buf=io.BytesIO();im.save(buf,'WEBP',quality=90)
 return '<img loading="lazy" alt="'+str(i)+'" src="data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode()+'">'
def item(u,v,title,copy):
 return '<article><div>'+img(u)+img(v)+'</div><h3>'+title+'</h3><p>'+copy+'</p></article>'
page="""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Press 33 • Art review</title>
<style>body{background:#19171d;color:#f9e9d0;font:16px/1.45 system-ui;max-width:1300px;margin:auto;padding:4vw}h1,h2{font:normal clamp(34px,5vw,64px) Georgia;margin-bottom:10px}small,a,h3{color:#98cfb2}a{margin-right:14px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(435px,100%),1fr));gap:24px}article div{display:flex;gap:2px}img{width:calc(50% - 1px)}p{max-width:74ch;margin:6px 0 22px}h3{margin:9px 0 0}nav{margin:24px 0}article{border-top:1px solid #736350;padding-top:12px}button{background:#9fd8b7;padding:10px;border:0;cursor:pointer}.tiny img{width:64px}.tiny section{grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))}</style>
<small>THE TRENCHES　 /　 PRESS 33　 /　 ART REVIEW</small>
<h1>Keep the cut legible</h1><p>Use 019 as the lighting reference, 005 for the high coat and 011 for open space. Keep the art direction. Hold the catalogue until the repeated figures and empty cuts have another pass.</p>
<nav><a href="#keep">References</a><a href="#fix">Rework</a><a href="#ids">Resident IDs</a><a href="#counts">Distribution</a><button onclick="document.body.classList.toggle('tiny')">Toggle 64 px</button></nav>
<h2 id="keep">Eight references</h2><p>Numbers here are provisional study positions. Each example sets a specific standard.</p><section>"""
refs=[(19,'Spire · dusk','The lamp picks out the hoist and leads the eye to the stairs. Keep the sky this quiet.'),(5,'Dome · high coat','Use the turn of the collar, shoulder strap and pocket depth as the garment benchmark. The rubble interrupts the route convincingly.'),(11,'Hook · open cut','The white lapels and dark channels hold their shapes at avatar scale. Keep the open excavation free of props.'),(26,'Anvil · overgrowth','Vines break up the stair rhythm. Thin the leaves at the landing so the door remains legible.'),(41,'Cowl · face contrast','The warm mask separates from the plum jaw. Keep the hood shadow above the eyes.'),(54,'Heart · reflected light','The pink sky, dark water and warm interior read as one time of day. The clothesline needs more clearance from the lamp.'),(56,'Fan · material colour','The ochre seam carries across the cliff. Use this balance of dark fabric and bright trim, with fewer competing details at the crown.'),(91,'Crest · silhouette','The pointed crown stays legible without a hat. Keep a clear gap between the eye and the mask.')]
board=Image.new('RGB',(1624,1632),'#19171d')
for j,(i,title,note) in enumerate(refs):
 page+=item('r'+str(i),str(i),f'{i:03}　{title}',note)
 for k,p in enumerate(['r','']):board.paste(Image.open(f'proof32/{p}{i}.webp').resize((400,400),Image.Resampling.LANCZOS),(4+j%2*812+k*402,4+j//2*408))
board.save('Press-33.jpg',quality=96)
page+='</section><h2 id="fix">Where the images repeat</h2><p>These are study positions. Compare each pair at 64 px. The artwork is shown in its original orientation.</p><section>'
for u,v,note in [('r3','r43','Both Fans wear the same patchwork coat and grill. A mirror or clipped shades carry too much of the distinction. Vary the collar or shoulder first.'),('r72','r89','Strapcoat and highcoat share the same neckline. Lower one lapel and let the strap change how the cloth falls.'),('r52','r97','Both Cowl faces nearly disappear inside the hood at small size. Separate lining from cheek and simplify the crossed trim.'),('16','36','The cut, wall height and ochre bed repeat. In 036, expose a second shelf and shorten the visible floor.'),('36','44','Mirroring repeats the same empty silhouette. Give 044 a narrower mouth and a different waterline. Keep the scene empty.'),('49','53','Closest trench match after mirroring. The laundry overlaps the light. Hang it to one side and vary the stair entry.')]:
 page+=item(u,v,'Studies '+u.strip('r').zfill(3)+' / '+v.strip('r').zfill(3),note)
page+='</section><h2 id="ids">Seven priority pairs</h2><p>These are Resident IDs from the larger preview. Four pairs share identical SVG markup from the neck through the trade layer, excluding the final grain path. Three other pairs share all stored fields except trench ID. Change one major garment or collar per pair and check the replacement against the full set.</p><section>'
for why,u,v in clashes:page+=item(u,v,f'#{u} / #{v}',why)
page+='''</section><h2 id="counts">Before the freeze</h2>
<p>Each of the four crafts and four trench families has 1,000 records in its own 4,000-row preview. The art board samples 100 pairings. Its 32 Captionists and 20 Vandals reflect sampling. Leave the craft weights alone.</p>
<p>All 4,000 Residents have a mask. Only two carry an explicit markings value. Decide whether a bare face can occur at birth before assigning weights. Cowl never has headgear. The dish occurs on 370 of the 1,481 Dome, Fan and Spire records combined.</p>
<p>All 745 non-abandoned sealed entrances receive rockfall. Test an intact sealed entrance beside a blocked one before locking this relationship. Preserve the 609 uninhabited cuts and 381 ruins as separate visual states for review.</p>
<h2>What was checked</h2><p>All 100 paired studies were reviewed on a contact sheet. Three comparisons covered 4,950 combinations each, using portraits, lower clothing and trenches. The trench check allows mirroring and excludes the skyline. A separate pass rendered 3,996 non-founder portraits directly at 64 px. All their pixel arrays differ. The seven priority pairs come from exact layer and record checks, independent of thumbnail scores. The wider trench pass counts traits only. No rarity promise or live change.</p>'''
Path('Press-33.html').write_text(page)
with zipfile.ZipFile('Press-33-Audit.zip','w',zipfile.ZIP_DEFLATED)as z:
 for p in Path('proof33').glob('*.csv'):z.write(p,p.name)
