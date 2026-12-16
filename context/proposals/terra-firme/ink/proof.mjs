import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const palette={bone:'#F3E7D2',sand:'#CCB8A0',ink:'#231A23',plum:'#3B2C3F',navy:'#2B425F',mint:'#70C78D',mustard:'#CC893B',terra:'#BE4E29',rust:'#933621',signal:'#F24723'}
// Luminance bands per pigment family preserve the cobalt, oxide and sea-glass roles.
// Keep red reserved. These two unmasked studies have no founder signal.
function plate(hex){
 const [r,g,b]=hex.slice(1).match(/../g).map(x=>parseInt(x,16))
 if(g>r+13 && b>r+8 && g>b)return r>183?'sand':'mint'
 if(b>r+20) return b<57?'ink':'navy'
 if(r>g*1.8&&r>115)return r<160?'rust':'terra'
 if(b>r||g>r)return r>103?'sand':r>57?'navy':r>32?'plum':'ink'
 if(r>240)return 'bone'
 if(r>=180)return 'sand'
 if(r>=140)return 'mustard'
 if(r>99)return 'plum'
 return r>=45?'plum':'ink'
}
for (const kin of ['Dome','Hook']){
 const source=readFileSync(kin+'.svg','utf8')
 const re=/#[0-9a-f]{6}\b/ig
 const svg=source.replace(re,c=>palette[plate(c)])
 const paints=new Set(svg.match(re))
 assert([...paints].every(c=>Object.values(palette).includes(c)))
 assert(!/opacity|script|<image|<filter|<pattern|gradient/i.test(svg))
 assert(Buffer.byteLength(svg)<24576)
 for(const m of svg.matchAll(/href="#([^"]+)"/g))assert(svg.includes('id="'+m[1]+'"'))
 assert.equal(svg.replace(re,'#'),source.replace(re,'#'))
 writeFileSync(kin+'-v2.svg',svg)
 console.log(kin,Buffer.byteLength(svg),new Set(source.match(re)).size,paints.size)
}

// Make a local side-by-side review without distributing the raster source again.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const target='1ee061eec8366840c234d9bf3d4ea0921de547d6:genesis/archive/targets/after-rain/plates/rain-1.webp'
const external=process.argv[2]
let plateBytes
if(external) plateBytes=readFileSync(external)
else {
 try { plateBytes=execFileSync('git',['show',target],{stdio:['ignore','pipe','ignore']}) }
 catch { console.log('Two SVG proofs complete. Provide a local rain-1.webp to include the original in the comparison.') }
}
if(plateBytes){
 assert.equal(createHash('sha256').update(plateBytes).digest('hex'),'1fbfd1518ee1686b91730af563c56c8b6a9e225a9d769a57a2e82336516eaddd','Expected the original rain-1.webp from #103')
 const plate='data:image/webp;base64,'+plateBytes.toString('base64')
 const image=(name)=>'data:image/svg+xml;base64,'+readFileSync(name+'.svg').toString('base64')
 const rows=['Dome','Hook'].map((name,i)=>{
   const cards=[plate,image(name),image(name+'-v2')].map((src,k)=>{
     const caption=['Original','Expanded inks','Palette v2'][k]
     return '<figure><div><img class="'+(k?'':'source '+(i?'bottom':''))+'" alt="'+name+' / '+caption+'" src="'+src+'"></div><figcaption>'+caption+'</figcaption></figure>'
   })
   return '<section><h2>'+name+'</h2><article>'+cards.join('')+'</article></section>'
 })
 const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>After Rain · Ink comparison</title><style>body{margin:4%;background:#10151e;color:#f3e7d2;font:17px system-ui}h1{font-size:clamp(35px,5vw,76px);letter-spacing:-.065em;margin-bottom:12px}article{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}figure{margin:0}figcaption{margin:12px 0;color:#ccb8a0}div{aspect-ratio:1;overflow:hidden}img{display:block;width:100%}.source{width:200%}.bottom{transform:translateY(-50%)}section{border-top:1px solid #434347;margin:28px 0}@media(max-width:680px){article{grid-template-columns:1fr}}</style><h1>After Rain</h1>Illustration studies · Raw vectors without simulated paper grain'+rows.join('')+'</html>'
 writeFileSync('compare.html',html)
 console.log('Open compare.html locally.')
}
