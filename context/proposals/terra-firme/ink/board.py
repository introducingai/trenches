"""Build a portable review from founder output and two original study boards."""
import base64,json,sys
from pathlib import Path
from hashlib import sha256
root,source,target=map(Path,sys.argv[1:])
def url(file,kind):
    return 'data:image/'+kind+';base64,'+base64.b64encode(file.read_bytes()).decode()
report=json.loads((root/'report.json').read_text())
if report!=json.loads(Path(__file__).with_name('founder-checks.json').read_text()):
    raise ValueError('unexpected render')
data={}
for n,row in report.items():
    for side in ('resident','trench'):
        for version in ('full','v2'):
            k=f'{n}-{side}-{version}'
            p=root/(k+'.svg')
            if version=='full' and sha256(p.read_bytes()).hexdigest()!=row[side]['sha256']:
                raise ValueError(k)
            data[k]=url(p,'svg+xml')
for name in ('north','south'):
    data[name]=url(source/(name+'.webp'),'webp')
target.write_text("""<!doctype html><html lang="en"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>The four founders · The Trenches</title>
<style>
*{box-sizing:border-box}body{background:#0d1720;color:#f9e6c7;font:15px Arial;margin:3vw auto;width:93%;max-width:1800px}
header,footer,section{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
small{color:#e8a566;font:600 12px monospace;letter-spacing:2px}h1{font-size:clamp(36px,5vw,78px);margin:12px 0;letter-spacing:-.06em}nav{display:flex;gap:4px;flex-wrap:wrap}
button{background:none;color:inherit;border:1px solid #53616a;border-radius:30px;padding:10px 14px;font-weight:bold;cursor:pointer}
button[aria-pressed=true]{color:#111923;background:#ffe9c9}main{display:grid;grid-template-columns:repeat(2,1fr);gap:30px 22px}
p{color:#c2c6c5;border-top:1px solid #44505a;padding:16px 0 5px;line-height:1.5}
article{min-width:0}figure{margin:0;aspect-ratio:2;overflow:hidden;display:flex;cursor:zoom-in}img{display:block;width:50%;flex:none;height:auto;align-self:flex-start}img.pair{width:100%}.lower{transform:translateY(-50%)}section{margin-top:12px}b{font-size:20px;letter-spacing:-.04em}span{color:#cfbea7;font-size:14px}dialog{width:min(96vw,165vh);background:#0d1720;color:inherit;border:none}dialog::backdrop{background:#040609ea}dialog figure{cursor:zoom-out}footer{margin-top:30px}a{color:inherit}@media(max-width:820px){main{grid-template-columns:1fr}button{padding:9px;font-size:12px}b{font-size:17px}}
</style>
<header><div><small>THE TRENCHES　 /　 GENESIS</small><h1>The four founders</h1></div><nav><button>Full-color render</button><button>Original studies</button><button>Legacy v2</button></nav></header>
<p id="note"></p><main></main><footer><small>FOUNDER REVIEW　 /　 01–04</small>Choose a pair to enlarge it.</footer><dialog><button>Close ×</button><div></div></dialog>
<script>
const art="""+json.dumps(data)+""",report="""+json.dumps(report)+"""
const grid=document.querySelector('main'),modal=document.querySelector('dialog'),tabs=[...document.querySelectorAll('nav button')]
const rows=[[6,'Lobo','The Beacon'],[9,'Dr. Graft','The Suture'],[3132,'Console','The Gateway'],[43,'Vozinha','The Printworks']]
function show(mode){
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
 document.querySelector('#note').textContent=['New colors on the existing founder rig and excavation plans. Each pair uses its own material palette.','Original illustrated studies for the right-facing portraits and inhabited coast. These are the art targets.','The same rig and plans using the previous ten-ink palette.'][mode]
 grid.replaceChildren()
 rows.forEach(([n,name,place],i)=>{
 const card=document.createElement('article'),v=mode===0?'full':'v2'
 const img=mode===1?'<img class="pair '+(i%2?'lower':'')+'" src="'+art[i<2?'north':'south']+'" alt="'+name+' and '+place+'">':['resident','trench'].map(s=>'<img src="'+art[n+'-'+s+'-'+v]+'" alt="'+name+' '+s+'">').join('')
 card.innerHTML='<figure tabindex="0" role="button" aria-label="Enlarge '+name+'">'+img+'</figure><section><b>'+name+'　<small>#'+String(n).padStart(4,'0')+'</small></b><span>'+place+(mode===0?'　·　'+report[n].resident.colours+' portrait colors':'')+'</span></section>'
 card.onclick=()=>{modal.querySelector('div').innerHTML=card.innerHTML;modal.showModal()}
 card.onkeydown=e=>{if(e.key==='Enter')card.click()}
 grid.append(card)
 })
}
tabs.forEach((b,i)=>b.onclick=()=>show(i));modal.onclick=()=>modal.close();show(0)
</script></html>""")
