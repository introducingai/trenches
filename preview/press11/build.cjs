const fs=require('fs'),assert=require('assert'),p=require('./load.cjs')
const code=fs.readFileSync(__dirname+'/coat.js','utf8')
const {cuts,dress}=Function(code+';return {cuts,dress}')()
const h=fs.readFileSync('Press-09.html','utf8')
const preview=h.replace('</script>',()=> '\n'+code+'\nconst original11=people.render;people.render=id=>[6,9,43,3132].includes(id)?original11(id):dress(original11(id),people.rows[id-1])\n</script>').replace('Press 09　','Press 11　').replace('url(pressEight(id))','url(original11(id))').replace('09 · ','11 · ').replace('08 · ','09 · ').replace('09-resident-','11-resident-').replace('08-resident-','09-resident-').replace('let id=3132,','let id=1,').replaceAll('Press 06 above · Press 06 below','Press 09 vs Press 11').replaceAll('Anatomy study','Founder unchanged')
const next=Function(preview.split('<script>')[1].split('</script>')[0]+';return people')()
Function(preview.split('<script>')[2].split('</script>')[0])
let max=0,counts={}
for(let i=1;i<=4000;i++){
 const s=p.render(i),v=next.render(i),g=p.rows[i-1]
 assert.equal(s===v,[6,9,43,3132].includes(i))
 assert.equal(v,next.render(i))
 assert.deepEqual(v.match(/#(?:F24723|ED4729)/gi),s.match(/#(?:F24723|ED4729)/gi))
 assert(!/undefined|NaN/.test(v))
 max=Math.max(max,Buffer.byteLength(v))
 counts[g.garment]=(counts[g.garment]||0)+1
}
console.log(max,counts)
assert(max<=24576)
fs.writeFileSync('Press-11.html',preview)
const kin='dome hook anvil crest heart fan spire cowl'.split(' ')
const ref=p.render(1).match(/<g id="trade">.*?<\/g>/)[0]
const bases=kin.map(k=>fs.readFileSync('samples/'+k+'.svg','utf8').replace(/<g id="trade">[\s\S]*?<\/g>/,()=>ref))
let j=0
for(const [garment,collar] of Object.entries(cuts))for(const s of bases){
 const v=dress(s,{bed:'chalk',colourway:'A',garment,collar})
 assert(Buffer.byteLength(v)<=24576)
 fs.writeFileSync('samples/look'+j+++'.svg',v)
}
const ui=fs.readFileSync(__dirname+'/gallery.js','utf8')
Function(code+ui)
fs.writeFileSync('Wardrobe-11.html',`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Trenches / The fitting room</title>
<style>body{background:#17171a;color:#fae7cc;font:15px Arial;margin:3vw}small,a{color:#98cbb6}h1{font-size:clamp(27px,4vw,56px);letter-spacing:-.05em;margin:14px 0}header{position:sticky;top:0;background:#17171a;padding:10px 0;display:flex;flex-wrap:wrap;gap:6px}select,button{font:inherit;color:inherit;background:#28292a;border:1px solid #484844;padding:9px;border-radius:10px;cursor:pointer}main{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}figure{margin:0;min-width:0}figure button,img{display:block;width:100%;padding:0;border:none}figcaption{padding:8px 0;text-transform:capitalize}a{float:right}dialog{padding:0;border:0;width:min(90vh,94vw)}dialog::backdrop{background:#000c}@media(max-width:760px){main{grid-template-columns:repeat(2,1fr)}select{max-width:44vw}}</style>
<small>THE TRENCHES　 /　 PRESS 11</small><h1>The fitting room</h1>14 garments · 8 kin · Bare-face studies with one brush. Select a portrait to enlarge.
<header><select aria-label="Garment" id="cut"></select><select aria-label="Kin" id="who"></select><select aria-label="Colour" id="tone"></select><select aria-label="Collar" id="neck"><option value="">Suggested collar</option><option>high</option><option>cowl</option><option>wrap</option><option>band</option></select><button id="next">Next garment →</button></header><main></main><dialog><img alt="Enlarged fitting"></dialog>
<script>const bases=${JSON.stringify(bases)},kin=${JSON.stringify(kin)};\n${code}\n${ui}</script>`)
