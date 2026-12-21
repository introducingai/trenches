import {C,project} from './portable.mjs'
import {review} from './review.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const stickers=new Set(JSON.parse(fs.readFileSync(new URL('./assets.json',import.meta.url))))
test('12 distinct bilingual briefs covering 8 professions and 72 editable projects',()=>{
 assert.equal(new Set(C.cards.map(c=>c.id)).size,12)
 assert.deepEqual(new Set(C.cards.flatMap(c=>c.roles)),new Set(MemeVoice.names))
 const signatures=new Set()
 for(const c of C.cards){
  assert.match(c.id,/^[a-z][a-z0-9-]+$/)
  assert.equal(new Set(c.roles).size,3)
  assert.ok(c.cue.length>=5)
  for(const lang of ['pt','en']){
   const l=c[lang]
   assert.ok(l.story.includes(l.anchor)&&l.anchor.length<=24,c.id)
   assert.ok(l.local&&l.skip&&l.rule&&l.angles.length===3)
   assert.ok(l.local!==c[lang==='pt'?'en':'pt'].local)
   for(let i=0;i<3;i++){
     const pr=project(c.id,lang,i),a=pr.scene
     assert.equal(pr.role,c.roles[i])
     assert.ok(a.layers.length>=3&&a.layers.length<=64)
     assert.ok(a.layers.find(t=>t.kind==='text'&&t.value.includes(l.anchor)))
     assert.ok(['cream','black'].includes(a.bg)||stickers.has('ct:'+a.bg))
     signatures.add(JSON.stringify(a))
     a.layers.pop()
     assert.notDeepEqual(a,project(c.id,lang,i).scene)
   }
  }
 }
 assert.equal(signatures.size,72)
})
test('cue ranking works in both locales and abstains on misses',()=>{
 for(const [text,id] of [['AIRdrop e claim','farm-resume'],['mint gas fee','gas-headliner'],
  ['grafico da QUEDA','crop-the-dip'],['noiva do casamento','recursive-rsvp'],['$SOL','sol-varal'],
  ['pote de FEIJAO','pote-de-feijao'],['same palm tree','palm-alibi']])
  assert.equal(C.matches(text)[0]?.card.id,id)
 assert.equal(C.matches('a solitary Tuesday').length,0)
})
test('remixes preserve a quoted fragment and source and retain the visual joke',()=>{
 const x=Wire73.quick('https://x.com/test/status/23','Today the gas fee is $33')
 for(const card of C.cards){
  const p=C.pitch(card,x,'$33')
  assert.equal(p.url,x.url)
  for(const t of p.takes)for(const l of ['pt','en']){
   const s=Scene70.check(C.scene(t,l),stickers)
   assert.ok(s.layers.filter(y=>y.kind==='text').length>=2)
   assert.ok(s.layers.some(y=>y.kind==='text'&&y.value.includes('$33')))
  }
 }
 const fee=C.lookup('gas-headliner'),source=Wire73.quick('','I paid $33 in gas for a $1 pigeon')
 assert.equal(Remix75.suggestion(fee,source.en,'gas'),'$33')
 const poster=C.pitch(fee,source,'$33','$1 pigeon')
 for(const t of poster.takes){
   const lines=C.scene(t,'en').layers.map(y=>y.value).join(' ')
   assert.ok(lines.includes('$1 pigeon')&&lines.includes('$33')&&!lines.includes('$19')&&!lines.includes('$2'))
 }
 assert.throws(()=>C.pitch(fee,source,'$33','made up'))
 for(const invalid of ['wrong','','$99','x'.repeat(25)])assert.throws(()=>C.pitch(C.cards[0],x,invalid))
})
test('blind order, exposure flags, locked vote, separate language, mode, skipped and unretained trials',()=>{
 for(const lang of ['pt','en'])for(const mode of ['cuts','quick']){
  C.seen.clear()
  const s=C.session(lang,mode,()=>0.41),unique=new Set()
  for(let n=0;n<12;n++){
   const t=s.trial(),id=t.card.id
   assert.equal(t.index,n)
   assert.equal(t.previewed,false)
   assert.deepEqual(t.sides,s.trial().sides)
   if(mode==='cuts')assert.notEqual(t.sides[0].i,t.sides[1].i)
   for(const side of t.sides)Scene70.check(side.kind==='card'?C.scene(side.take,lang):Wire73.compiled(side.take,lang),stickers)
   assert.throws(()=>s.vote(id,'C','miss',true))
   assert.throws(()=>s.vote(id,'A','unknown',true))
   if(n===2)C.seen.add(id)
   const result=s.vote(id,['skip','A','B','tie','neither'][Math.min(n,4)],'line',n!==1)
   assert.equal(result.previewed,n===2)
   assert.throws(()=>s.vote(id,'A','drawing',true))
   unique.add(id)
  }
  assert.equal(s.trial(),null)
  assert.equal(unique.size,12)
  assert.equal(s.count,10)
  const report=s.report(),stats=review(report)
  assert.equal(stats.previewed,1);assert.equal(stats.tie,1);assert.equal(stats.neither,8)
  assert.equal(Object.values(stats.exposures).reduce((a,b)=>a+b),20)
  report.rounds[0].pair[0].role='fake';assert.throws(()=>review(report))
  assert.equal(review(s.report()).saved,10)
  s.reset();assert.equal(s.count,0)
 }
})
test('balanced support for all ordered pairs and both baseline sides',()=>{
 let seed=37
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
 for(const mode of ['cuts','quick']){
  const pairs=new Set()
  for(let n=0;n<300;n++){
    const s=C.session('pt',mode,rng)
    pairs.add(s.trial().sides.map(x=>x.kind+x.i).join('-'))
    s.reset()
  }
  assert.equal(pairs.size,mode==='cuts'?6:18)
 }
})
for(const path of process.argv.slice(2))test('private shell and all 72 scene bindings • '+path,()=>{
 const html=fs.readFileSync(path,'utf8'),scripts=Array.from(html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g),s=>s[1])
 assert.equal(scripts.length,5)
 scripts.forEach(s=>new vm.Script(s))
 const shell={}
 vm.runInNewContext(scripts[0]+';globalThis.assets=A.stickers',shell)
 assert.deepEqual(Object.keys(shell.assets).sort(),[...stickers])
 const js=scripts.at(-1)
 const wire=js.slice(js.indexOf('globalThis.Wire73='),js.indexOf('function openStudio73('))
 const module=js.slice(js.indexOf(';globalThis.Cards75='),js.indexOf('globalThis.openStudio70='))
 vm.runInNewContext(wire+'\n'+module,shell)
 assert.ok(js.includes('lab75.sync()')&&js.includes("case 'cards75'")&&js.includes("location.hash==='#bench'"))
 for(const c of shell.Culture75.cards)for(const l of ['en','pt']){
   const p=shell.Culture75.pitch(c)
   const baseline=shell.Wire73.quick('',c[l].story)
   p.takes.forEach((take,i)=>{
     const r=shell.Wire73.dress({layers:[]},take,l)
     assert.equal(JSON.stringify(r),JSON.stringify(project(c.id,l,i).scene))
     assert.equal(JSON.stringify(shell.Wire73.dress(null,baseline.takes[i],l)),JSON.stringify(Wire73.compiled(Wire73.quick('',c[l].story).takes[i],l)))
   })
 }
})
