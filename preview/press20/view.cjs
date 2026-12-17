const fs=require('fs'),source=n=>fs.readFileSync(__dirname+'/../press'+n+'/press.cjs','utf8').split('module.exports')[0]
const refs=['Lobo-Graft','Console-Vozinha'].map(n=>fs.readFileSync('Press-14/'+n+'.png').toString('base64'))
fs.writeFileSync('Press-20.html',`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>The Trenches • Press 20</title>
<style>body{background:#201b22;color:#fae7ca;margin:3vw;font:16px system-ui}main{max-width:1400px;margin:auto}small,a{color:#93d2b4}h1{font:clamp(32px,5vw,62px) Georgia;margin:12px 0}h2{font:27px Georgia;margin-top:2em}article{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}div{position:relative;aspect-ratio:1;overflow:hidden}img{width:100%;display:block}aside{position:absolute;inset:0;background-size:200% 200%}a{float:right}p{margin:10px 0}figure{margin:0}button{background:#332b31;color:inherit;padding:9px 15px;border:1px solid #806b58;border-radius:24px;cursor:pointer}button[aria-pressed=true]{background:#ffe5b6;color:#221a27}div>*{transform-origin:var(--focus,center);transform:scale(var(--scale,1))}nav{position:sticky;top:0;padding:10px 0;background:#201b22;z-index:2}@media(max-width:700px){article{grid-template-columns:1fr}}</style>
<main><small>THE TRENCHES　/　PRESS 20　·　STUDIO PREVIEW</small><h1>Light on the coast</h1>
<nav><button aria-pressed=true>Full view</button> <button>Horizon</button> <button>Descent</button> <button>Floor</button></nav>
<script>
const old=(()=>{${source(19)};return render})()
${source(20)}
const refs=${JSON.stringify(refs)}
const names=['Lobo · #0006','Dr. Graft · #0009','Console · #3132','Vozinha · #0043']
for(const [i,id] of [6,9,3132,43].entries()){
 const o=recipes.find(r=>r.id===id),row=document.createElement('section')
 const fig=(name,fn)=>{const url=URL.createObjectURL(new Blob([fn(o)],{type:'image/svg+xml'}))
 return '<figure><div><img alt="'+names[i]+'" src="'+url+'"></div><p>'+name+'<a download="'+o.id+'-'+name.slice(0,2)+'.svg" href="'+url+'">Save SVG</a></p></figure>'}
 row.innerHTML='<h2>'+names[i]+'</h2><article><figure><div><aside role="img" aria-label="Original study"></aside></div><p>14 · Illustration</p></figure>'+fig('20 · Render',render)+'</article>'
 const bg=row.querySelector('aside').style
 bg.backgroundImage='url(data:image/png;base64,'+refs[i>>1]+')'
 bg.backgroundPosition='100% '+(i%2?100:0)+'%'
 if(i>=2)row.insertAdjacentHTML('beforeend','<details><summary>Compare the lighting change</summary><article>'+fig('19 · Previous',old)+fig('20 · Revised',render)+'</article></details>')
 document.querySelector('main').append(row)
}
const buttons=document.querySelectorAll('button')
buttons.forEach((b,i)=>b.onclick=()=>{
 buttons.forEach(x=>x.setAttribute('aria-pressed',b===x))
 document.querySelectorAll('section').forEach((row,j)=>{
 row.style.setProperty('--scale',i?2.15:1)
 row.style.setProperty('--focus',(['center',[72,64,84,14][j]+'% 4%',[48,42,87,39][j]+'% 52%','45% 97%'])[i])})})
</script></main>`)
