const fs=require('fs')
const refs=['Console-Vozinha','Lobo-Graft','Heart-Hook','Spire-Cowl'].map(n=>fs.readFileSync('Press-14/'+n+'.png').toString('base64'))
const source=fs.readFileSync(__dirname+'/press.cjs','utf8').split('module.exports')[0]
fs.writeFileSync('Press-22.html',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Eight cuts • The Trenches</title>
<style>
*{box-sizing:border-box}body{background:#201c21;color:#f5e4c8;font:16px system-ui;margin:auto;padding:4vw;max-width:1560px}
small,a{color:#97ccae;letter-spacing:.07em}h1{font:normal clamp(44px,6vw,80px) Georgia;margin:.2em 0}
nav{position:sticky;top:0;z-index:1;background:#201c21;padding:12px 0;display:flex;flex-wrap:wrap;gap:6px}
button{font:inherit;font-size:14px;border:1px solid #756052;border-radius:24px;background:none;color:inherit;padding:9px 14px;cursor:pointer}
button[aria-pressed=true]{background:#f4ddb8;color:#251f20}
main{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
article{margin:12px 0}figure{margin:0;display:flex;gap:2px}
aside,img{width:100%;min-width:0;aspect-ratio:1;object-fit:contain;background-size:200% 200%}
aside{display:none}main[data-mode="1"],main[data-mode="2"]{grid-template-columns:repeat(2,minmax(0,1fr))}
main[data-mode="1"] aside,main[data-mode="2"] aside{display:block}
h2{font:normal 22px Georgia;margin:12px 0 4px}p{color:#cfbcaa;font-size:14px;margin:4px 0 18px}
a{font-size:12px;float:right;margin-top:6px}
@media(max-width:850px){main{grid-template-columns:repeat(2,minmax(0,1fr))}main[data-mode="1"],main[data-mode="2"]{grid-template-columns:1fr}a{float:none;display:block}h2{font-size:19px}}
</style>
<small>THE TRENCHES　/　PRESS 22</small><h1>Eight cuts on the coast</h1>
<nav><button>Trenches</button><button>Compare studies</button><button>Resident pairs</button></nav>
<p id="caption"></p><main></main><script>
${source}
const refs=${JSON.stringify(refs)}
const rows=[[3132,'Console',0,0],[6,'Lobo',1,0],[43,'Vozinha',0,1],[9,'Dr. Graft',1,1],['Heart','Heart',2,0],['Hook','Hook',2,1],['Spire','Spire',3,0],['Cowl','Cowl',3,1]]
const gallery=document.querySelector('main')
const families={return:'Returned Enclosure',court:'Sounding Court',comb:'Evaluation Comb',fold:'Folded Traverse'}
for(const [id,name,sheet,bottom] of rows){
 const recipe=recipes.find(o=>o.id===id)
 const url=URL.createObjectURL(new Blob([render(recipe)],{type:'image/svg+xml'}))
 const card=document.createElement('article')
 card.innerHTML='<figure><aside></aside><img alt="'+name+' trench" src="'+url+'"></figure><a download="'+id+'-22.svg" href="'+url+'">Save SVG</a><h2>'+name+'</h2><p>'+families[recipe.form]+'</p>'
 const ref=card.querySelector('aside')
 ref.style.backgroundImage='url(data:image/png;base64,'+refs[sheet]+')'
 ref.style.backgroundPositionY=bottom?'100%':'0%'
 gallery.append(card)
}
const buttons=document.querySelectorAll('button')
function mode(i){
 gallery.dataset.mode=i
 document.querySelector('#caption').textContent=['Four founders followed by four new studies. Each column shares a trench family.','Left · Press 14 illustration　 /　 Right · Press 22 deterministic render','Left · Press 14 portrait reference　 /　 Right · Press 22 trench study. Pairings are illustrative.'][i]
 document.querySelectorAll('aside').forEach(a=>a.style.backgroundPositionX=i===2?'0%':'100%')
 buttons.forEach((b,k)=>b.setAttribute('aria-pressed',i===k))
}
buttons.forEach((b,k)=>b.onclick=()=>mode(k))
mode(0)
</script>`)
