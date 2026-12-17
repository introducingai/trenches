const fs=require('fs'),source=n=>fs.readFileSync(__dirname+'/../press'+n+'/press.cjs','utf8').split('module.exports')[0]
const ref=fs.readFileSync('Press-14/Console-Vozinha.png').toString('base64')
fs.writeFileSync('Press-19.html',`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Press 19 · Salt grass and slate</title>
<style>body{background:#1e191e;color:#f6e5cd;margin:3vw;font:16px system-ui}main{max-width:1680px;margin:auto}small,a{color:#96cbac}h1{font:clamp(30px,5vw,60px) Georgia;margin:12px 0}h2{font:26px Georgia}article{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}div{position:relative;aspect-ratio:1;overflow:hidden}img{width:100%;display:block}aside{position:absolute;inset:0;background:url(data:image/png;base64,${ref}) 100% 0%/200% 200%}section:first-of-type aside{background-position:100% 100%}a{float:right}p{margin:10px 0}figure{margin:0}button{background:#332b31;color:inherit;padding:9px 15px;border:1px solid #806b58;border-radius:24px;cursor:pointer}button[aria-pressed=true]{background:#ffe5b6;color:#221a27}div>*{transform-origin:var(--focus,center);transform:scale(var(--scale,1))}@media(max-width:750px){article{grid-template-columns:1fr}}</style>
<main><small>THE TRENCHES　/　PRESS 19</small><h1>Salt grass and slate</h1>
<nav><button aria-pressed=true>Full view</button> <button>Light &amp; horizon</button> <button>Walkways</button> <button>Floor</button></nav>
<script>
const old=(()=>{${source(18)};return render})()
${source(19)}
for(const o of recipes.slice().reverse()){
 const row=document.createElement('section')
 const fig=(name,fn)=>{const url=fn?URL.createObjectURL(new Blob([fn(o)],{type:'image/svg+xml'})):''
 return '<figure><div>'+(fn?'<img alt="'+name+'" src="'+url+'">':'<aside role="img" aria-label="Original study"></aside>')+'</div><p>'+name+(fn?'<a download="'+o.id+'-'+name.slice(0,2)+'.svg" href="'+url+'">Save SVG</a>':'')+'</p></figure>'}
 row.innerHTML='<h2>'+(o.id===43?'Vozinha · #0043':'Console · #3132')+'</h2><article>'+fig('14 · Illustration')+fig('18 · Previous render',old)+fig('19 · Revised render',render)+'</article>'
 document.querySelector('main').append(row)
}
const buttons=document.querySelectorAll('button')
buttons.forEach((b,i)=>b.onclick=()=>{
 buttons.forEach(x=>x.setAttribute('aria-pressed',b===x))
 document.querySelectorAll('section').forEach((row,j)=>{
 row.style.setProperty('--scale',i?2.25:1)
 row.style.setProperty('--focus',[['center','8% 5%','50% 42%','43% 96%'],['center','80% 2%','93% 65%','43% 100%']][j][i])})})
</script></main>`)
