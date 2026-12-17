const fs=require('fs')
const src=fs.readFileSync('press24/lab.cjs','utf8').split('module.exports')[0]
fs.writeFileSync('Press-24.html',`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>The Trenches · Excavation workshop</title>
<style>
*{box-sizing:border-box}body{background:#201c22;color:#f5e7cf;font:16px system-ui;margin:auto;padding:3vw;max-width:1500px}header,footer,nav{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}header{border-bottom:1px solid #655445;padding-bottom:18px}small{letter-spacing:.12em;color:#8cd9af;font:13px monospace}h1{font:clamp(30px,4vw,52px) Georgia;margin:8px 0}main{display:grid;grid-template-columns:1fr 360px;gap:30px;margin:24px auto}figure{margin:0}img{width:100%;aspect-ratio:1;display:block;background:#26232a}aside{display:grid;grid-template-columns:1fr 1fr;gap:6px}aside small{grid-column:1/-1}label{min-width:0;display:block;color:#d3b998;font-size:14px;margin-bottom:12px}select,button,a{border:1px solid #736450;background:#2f2930;color:#f6e2c6;padding:10px 12px;border-radius:6px;font:inherit;text-decoration:none;cursor:pointer}select{display:block;width:100%;font-size:16px;margin-top:3px}a{background:#98dab1;color:#14251b}p{font-size:14px;color:#cfbca9}figcaption{margin:10px 0}section{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-content:start}section.single{grid-template-columns:1fr}section.single figure:first-child{display:none}footer{margin-top:15px}nav{justify-content:start}button:hover{border-color:#98dab1}
@media(max-width:960px){main{display:flex;flex-direction:column;gap:10px}aside{display:grid;grid-template-columns:1fr 1fr;gap:6px}aside>*:not(label){grid-column:1/-1}select{min-width:0}label{min-width:0}}
</style>
<header><div><small>THE TRENCHES　/　PRESS 24</small><h1>Excavation workshop</h1></div><nav><button id="compare">Focus on variation</button><button id="next">Next layout →</button></nav></header>
<main><section id="plates"><figure><img alt="Reference trench" id="original"><figcaption>Reference · same surface traits</figcaption></figure><figure><img alt="Trench variation" id="variant"><figcaption id="title"></figcaption></figure></section>
<aside id="options"><small>STUDIO PREVIEW</small></aside></main>
<footer><p id="status"></p><a id="save">Save SVG ↓</a></footer>
<p>The left plate holds the structure at its starting settings. The right plate follows every control. High sun excludes rain in this study. The preview code identifies a trait combination. No token or rarity is assigned.</p>
<script>
${src}
const el=id=>document.getElementById(id)
const fields={}
const options={...axes,...struct},fieldsOrder=Object.keys(options);let step=1,last=-1
for(const k of fieldsOrder){
 const label=document.createElement('label')
 label.textContent=k[0].toUpperCase()+k.slice(1)
 const field=document.createElement('select')
 options[k].forEach((v,i)=>field.add(new Option(v,i)))
 fields[k]=field
 label.append(field);el('options').append(label)
 field.onchange=()=>show({t:Object.fromEntries(keys.map(s=>[s,+fields[s].value])),s:Object.fromEntries(controls.map(s=>[s,+fields[s].value]))})
}
function put(id,text){
 const target=el(id)
 if(target.src)URL.revokeObjectURL(target.src)
 target.src=URL.createObjectURL(new Blob([text],{type:'image/svg+xml'}))
}
function show({t,s}){
 if(!legal(t))t.weather=0
 for(const k of fieldsOrder)fields[k].value=t[k]??s[k]
 fields.weather.options[2].disabled=t.light===1
 const n=code24(t,s),base=encode(t)*64
 if(last!==base)put('original',plate(base))
 last=base
 put('variant',plate(n))
 el('save').href=el('variant').src
 el('save').download='P24-'+n+'.svg'
 el('title').textContent=axes.layout[t.layout]+' · '+axes.geology[t.geology]+' · '+axes.light[t.light]
 el('status').textContent='P24 / '+n+'　·　'+axes.weather[t.weather]+'　·　'+axes.architecture[t.architecture]+'　·　'+axes.vegetation[t.vegetation]+'　·　'+axes.fixture[t.fixture]
}
el('next').onclick=()=>show(read24(examples[step=(step+2)%examples.length]))
el('compare').onclick=()=>{el('compare').textContent=el('plates').classList.toggle('single')?'Compare structures':'Focus on variation'}
show(read24(examples[1]))
</script>`)
