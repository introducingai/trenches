const fs=require('fs'),assert=require('assert/strict'),hash=s=>require('crypto').createHash('sha256').update(s).digest('hex')
const read=f=>fs.readFileSync(f,'utf8'),history=require('./history.cjs')
for(const name of ['lab','empty']){
 let src=read('press31/'+name+'.cjs')
 function patch(a,b){assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b)}
 patch('function variation(n){',`function variation(n){const v=base(n);return {...v,...require('./history.cjs')(n,v)}}
function base(n){`)
 if(name==='empty')patch('if(o.model.bank){',"if(o.model.trace==='Ruins'){")
 else{
 patch(' const t=o.traits',` let rand=o.model.seed
 const pick=n=>(rand=(Math.imul(rand,1664525)+1013904223)>>>0,rand/4294967296*n)
 const t=o.traits`)
 patch(' }\n function deck(',read('press32/mineral.js')+' }\n function deck(')
 patch(' }\n}\n if(F!==2){',' }\n'+read('press32/traces.js')+'}\n if(F!==2){')
 }
 fs.writeFileSync('press32/'+name+'.cjs',src)
}
const full=require('./lab.cjs'),empty=require('./empty.cjs')
for(const row of read('proof31/pairs.csv').trim().split('\n').slice(1)){
 const [i,,,,,,code,,rh,th]=row.trim().split(',')
 if(process.argv.length>2&&!process.argv.slice(2).includes(i))continue
 const n=+code,v=full.variation(n),m=v.state===0?empty:full
 assert.deepEqual(history(n,v),history(n,{...v,bank:1-v.bank,crop:0}))
 const svg=m.plate(n)
 assert(!/NaN|undefined|Infinity/.test(svg));assert.equal(hash(svg),hash(m.plate(n)))
 if(v.trace==='Quiet')assert.equal(hash(svg),th)
 if(v.trace==='Uninhabited')assert.equal(hash(svg),hash(read('proof30/'+i+'.svg')))
 fs.writeFileSync('proof32/'+i+'.svg',svg)
 assert.equal(hash(read('proof31/r'+i+'.svg')),rh)
 for(const ext of ['svg','webp'])fs.copyFileSync('proof31/r'+i+'.'+ext,'proof32/r'+i+'.'+ext)
 console.log(i,v.trace)
}
