const fs=require('fs'),source=fs.readFileSync(__dirname+'/press.cjs','utf8').split('module.exports')[0]
const ref=fs.readFileSync('Press-14/Console-Vozinha.png').toString('base64')
fs.writeFileSync('Press-15.html',`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Press 15 · The Listening Coast</title>
<style>body{background:#1e191e;color:#f6e5cd;margin:3vw;font:16px system-ui}main{max-width:1254px;margin:auto}small,a{color:#96cbac}h1{font:clamp(30px,5vw,60px) Georgia;margin:12px 0}h2{font:26px Georgia}article{display:grid;grid-template-columns:1fr 1fr;gap:5px}div{position:relative;aspect-ratio:1}img{width:100%;display:block}aside{position:absolute;inset:0;background:url(data:image/png;base64,${ref}) 100% 0%/200% 200%}section:last-child aside{background-position:100% 100%}label{display:flex;gap:14px;align-items:center;margin:24px 0}input{accent-color:#9bd3ba;flex:1}a{float:right;font-size:14px}p{margin:10px 0}figure{margin:0}footer{color:#cebaa9;padding:20px 0}@media(max-width:650px){article{grid-template-columns:1fr}label{font-size:14px}}</style>
<main><small>THE TRENCHES　/　PRESS 15</small><h1>The Listening Coast</h1>
<label>Overlay on right · Render <input type=range min=0 max=100 value=0> Reference</label>
<script>
${source}
for(const o of recipes){
 const svg=render(o),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})),row=document.createElement('section')
 row.innerHTML='<h2><a download="'+o.id+'.svg" href="'+url+'">Save SVG ↓</a>'+(o.id===43?'Vozinha · #0043':'Console · #3132')+'</h2><article><figure><div><aside></aside></div><p>14　/　Illustration</p></figure><figure><div><img alt="Rendered Trench" src="'+url+'"><aside style="opacity:0"></aside></div><p>15　/　Deterministic SVG</p></figure></article>'
 document.querySelector('main').append(row)
}
document.querySelector('input').oninput=e=>document.querySelectorAll('figure+figure aside').forEach(el=>el.style.opacity=e.target.value/100)
</script></main><footer>Two authored studies · The slider changes the comparison only. SVG exports contain the render alone.</footer>`)
