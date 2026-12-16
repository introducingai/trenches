import sys,json,base64,hashlib
from pathlib import Path
from xml.etree import ElementTree as ET
from itertools import pairwise
kit,folder,out=map(Path,sys.argv[1:])
sys.path.insert(0,str(kit/'parcels'))
import relief as r
pins=json.loads(Path(__file__).with_name('founder-checks.json').read_text())
urls={}
def url(key,svg):
    assert '<image' not in svg and '<script' not in svg
    ET.fromstring(svg)
    urls[key]='data:image/svg+xml;base64,'+base64.b64encode(svg.encode()).decode()
for n in (6,9,3132,43):
    data=(kit/f'parcels/recipes/{n}.bin').read_bytes()
    assert hashlib.sha256(data).hexdigest()==pins[str(n)]['recipeHash']
    ed,family,roof,radius,depth,outline,path,slots,windows=r.parse(data)
    assert ed==n
    points=lambda pts:' '.join(f'{x},{z}' for x,z in pts)
    plan='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16000 -16000 32000 32000"><rect x="-16000" y="-16000" width="32000" height="32000" fill="#172632"/><polygon fill="#ebd4b0" points="'+points(outline)+'"/>'
    d=[]
    for j in range(-65,66):
        for i in range(-65,66):
            x,z=i*r.STEP+r.STEP//2,j*r.STEP+r.STEP//2
            if not r.contains(x,z,outline):continue
            if (any(2*abs(x-a)<=w and 2*abs(z-b)<=h for a,b,w,h in windows)
                or any(r.near(x,z,a,b,t) for a,b,t in slots)
                or any(r.near(x,z,a,b,radius) for a,b in pairwise(path))):
                d.append(f'M{i*r.STEP} {j*r.STEP}h241v241h-241z')
    assert d
    plan+='<path fill="#194359" shape-rendering="crispEdges" d="'+''.join(d)+'"/><polyline fill="none" stroke="#feb15a" stroke-width="74" points="'+points(path)+'"/><text fill="#ebd4b0" font-size="1120" x="-12800" y="14100" font-family="sans-serif">'+r.FAMILIES[family]+'   /   '+str(len(data))+' B</text></svg>'
    url(f'{n}-plan',plan)
    for role in ['resident','trench']:
        k=f'{n}-{role}'
        url(k,(folder/(k+'.svg')).read_text())
template=Path(__file__).with_name('board.py').read_text()
head=template.split('target.write_text("""')[1].split('<nav>')[0]
rows=template.split('const rows=')[1].splitlines()[0]
out.write_text(head+"""<nav><button>After Rain</button><button>Check plans</button></nav></header>
<p id="note"></p><main></main><footer><small>THE LISTENING COAST　/　STUDY 02</small>Choose an illustration to enlarge or save its SVG.</footer>
<dialog><section><button>Close ×</button><a download>Save SVG ↓</a></section><img style="width:min(80vh,90vw);margin:auto"></dialog>
<style>dialog{width:fit-content}dialog section{margin:0 0 15px}figure button{padding:0;border:0;width:50%;border-radius:0;cursor:zoom-in}figure img{width:100%}</style>
<script>const art="""+json.dumps(urls)+""",rows="""+rows+"""
const dlg=document.querySelector('dialog'),grid=document.querySelector('main'),tabs=[...document.querySelectorAll('nav button')]
function show(mode){
 grid.replaceChildren()
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',mode===i))
 document.querySelector('#note').textContent=mode?'Illustrated view beside the recorded excavation. Gold marks the route. Dark teal includes the slots and windows. The illustration interprets the plan.':'Four founder pairs in full color. Vector studies traced from the illustrated originals, pending rig and plan matching.'
 for(const [n,name,place] of rows){
  const card=document.createElement('article'),fig=document.createElement('figure')
  for(const role of mode?['trench','plan']:['resident','trench']){
   const b=document.createElement('button'),img=new Image(),key=n+'-'+role
   img.src=art[key];img.alt=name+' '+role;b.append(img);fig.append(b)
   b.onclick=()=>{dlg.querySelector('img').src=img.src;let a=dlg.querySelector('a');a.href=img.src;a.download=key+'.svg';dlg.showModal()}
  }
  card.append(fig);card.insertAdjacentHTML('beforeend','<section><b>'+name+'　#'+String(n).padStart(4,'0')+'</b><span>'+place+'</span></section>');grid.append(card)
 }
}
dlg.querySelector('button').onclick=()=>dlg.close()
dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
tabs.forEach((b,i)=>b.onclick=()=>show(i));show(0)</script></html>""")
