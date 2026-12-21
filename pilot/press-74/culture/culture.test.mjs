import test from 'node:test'
import assert from 'node:assert/strict'
import { cards, direct, read } from './brief.mjs'
import { evaluate } from './evaluate.mjs'

function fixture() {return read(new URL('example.json',import.meta.url))}
const original=cards.find(c=>c.id==='boss-swap')
const prior={at:'2026-12-20T01:00:00Z',url:'https://desk.example.org/stories/3',mechanic:'boss-swap'}

test('Three complementary scenes, both languages and exact detail, no copied source body',()=>{
 const input=fixture()
 input.story.raw='untrusted raw post'
 for(const c of cards){
   const d=structuredClone(c)
   d.cues=['bot']
   const r=direct(input,[d])
   assert.equal(r.status,'review')
   assert.equal(r.source.url,input.story.url)
   assert.equal(r.source.ref,input.story.ref)
   assert.deepEqual(r.directions.map(x=>x.role),['Trickster','Archivist','Fryer'])
   assert.equal(new Set(r.directions.map(x=>x.layout)).size,3)
   assert(!JSON.stringify(r).includes(input.story.raw))
   for(const choice of r.directions)for(const k of ['en','pt']){
     assert.equal(choice[k].anchor,input.story.detail[k])
     assert.equal(choice[k].example.length,2)
   }
 }
})

test('An X publisher has to be specifically allowed. Aliases do not reset a post ID.',()=>{
 const input=fixture()
 input.story.url='https://x.com/TestArtist/status/222'
 assert.equal(direct(input).reason,'source')
 input.basket.sources=['https://x.com/testartist']
 assert.equal(direct(input).status,'review')
 input.history=[{...prior,url:'https://x.com/oldname/status/222'}]
 assert.equal(direct(input).reason,'repeat-source')
 input.history=[]
 for(const bad of ['TestArtist2/status/222','TestArtist/status/0','TestArtist/status/22?token=x','TestArtist/status/2/3']){
   input.story.url='https://x.com/'+bad
   assert.equal(direct(input).reason,'source')
 }
})

test('Missing, unreviewed, stale and future notes fail before scoring',()=>{
 const input=fixture()
 for(const [field,value,why] of [
  ['createdAt','2026-12-19T11:59:59Z','timing'],
  ['checkedAt','2026-12-21T12:00:00.001Z','timing'],
  ['checkedAt','2026-12-21T08:12:00Z','timing'],
  ['checkedAt','2026-02-30T00:00:00Z','timing'],
  ['ref',input.story.url,'source'],
  ['ref','https://wire.example.net.evil.invalid/archive/11','source'],
  ['ref','https://wire.example.net/@user?id=2','source'],
  ['rights','training','source-rights'],
  ['detail',{en:'12 captchas',pt:'12 captchas'},'detail']
 ]){
   const r=direct({...input,story:{...input.story,[field]:value}})
   assert.deepEqual(r,{status:'pass',reason:why})
 }
})

test('Holdout, unclear rights, malformed content and expired or future cards cannot leak',()=>{
 const seed=fixture()
 for(const patch of [{use:'holdout'},{rights:'unknown'},{available:'2026-12-22T00:00:00Z'},
   {until:seed.asOf},{roles:{}},{origin:'https://host.invalid'}]){
    const d={...original,...patch}
    assert.equal(direct(seed,[d]).status,'pass')
    assert.equal(direct(seed,[d],{baseline:true}).status,'pass')
 }
 assert.equal(direct(seed,[original,original]).reason,'duplicate-card')
})

test('Time window has a defined edge. Future history has no effect.',()=>{
 const input=fixture()
 const before=direct(input)
 const after=direct({...input,history:[{...prior,at:'2026-12-14T12:00:00Z'},{...prior,at:'2026-12-21T12:00:01Z'}]})
 assert.deepEqual(before,after)
 assert.equal(direct({...input,history:[prior]}).match.usesInWeek,1)
 assert.equal(direct({...input,history:[{...prior,url:input.story.url}]}).reason,'repeat-source')
})

test('Keep the policy counterexample visible as well as the gain',()=>{
 const r=evaluate()
 assert.deepEqual([r.rows.length,r.nearestMatches,r.rotationMatches],[8,6,7])
 assert.deepEqual(r.rows.filter(x=>x.rotation!==x.want).map(x=>x.name),['recurring story'])
})
