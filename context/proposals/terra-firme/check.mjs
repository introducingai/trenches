// Run from a reviewed checkout. Executes this directory's own inline artwork module.
import {readFileSync, mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {runInNewContext} from 'node:vm'
import {strict as assert} from 'node:assert'
const html=readFileSync(new URL('residents.html', import.meta.url),'utf8')
const code=html.split('<script>')[1].split('const $=s=>')[0]
assert(!code.includes('document.'))
const {parts,render,founder,inks,families}=runInNewContext(code+'\n;({parts,render,founder,inks,families})',{}, {timeout:1000})
const allowed='#F3E7D2 #CCB8A0 #231A23 #3B2C3F #2B425F #70C78D #CC893B #BE4E29 #933621 #F24723'.split(' ')
assert.deepEqual(Object.values(inks),allowed)
const out=process.argv[2]
if(out)mkdirSync(out,{recursive:true})
const sizes=[]
function check(name,svg,signals=0){
 assert.match(svg,/viewBox="0 0 256 256"/)
 assert(!/image|opacity|filter|foreignObject|script|href|style/.test(svg))
 for(const [,paint] of svg.matchAll(/(?:fill|stroke)="([^"]+)"/g))assert(paint==='none'||allowed.includes(paint))
 assert.equal(svg.split(inks.r).length-1,signals)
 const bytes=Buffer.byteLength(svg)
 assert(bytes<=24576)
 sizes.push(bytes)
 if(out)writeFileSync(join(out,name+'.svg'),svg,{flag:'wx'})
 console.log(name,bytes)
}
function changes(a,b){return Object.keys(a).filter(key=>a[key]!==b[key])}
for(const k of families){
 const bare=parts(k),fit=parts(k,true)
 assert.deepEqual(changes(bare,fit),['mask'])
 assert.equal(fit.mask===parts('dome',true).mask,k!=='crest')
 for(const layer of ['garment','collar','disc'])assert.equal(bare[layer],parts('dome')[layer])
 check(k+'-bare',render(k))
 check(k+(k==='crest'?'-stitched':'-pleated'),render(k,true))
}
for(const masked of [false,true])assert.deepEqual(changes(parts('hook',masked),parts('dome',masked)),['head'])
assert.throws(()=>render('hook',true,true))
for(const n of ['lobo','graft','console','vozinha'])check(n,founder(n),1)
assert.equal(sizes.length,20)
console.log('20 proofs. Largest SVG',Math.max(...sizes),'bytes.')
