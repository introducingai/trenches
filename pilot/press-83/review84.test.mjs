import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {append,sha} from './memory.mjs'
import {plan} from './plan.mjs'
import {approve,draft,release} from './outbox.mjs'
import {imageBrief} from './imagebrief.mjs'
import {compare} from './sameness.mjs'
const f=JSON.parse(readFileSync(new URL('./fixtures/stories.json',import.meta.url)))
const b={...f.brief,reactions:[{url:'https://paper.example.net/reactions',excerpt:'Fixture: imaginary responses'}]}
const c=f.candidates.map(x=>({...x,basis:x.reads==='reaction'?b.reactions[0].url:b.sources[0].url}))
test('Portuguese voting cannot schedule an English exploration turn',()=>{
 const before=plan(b,c,'en',[])
 const history=append([],{...f.votes[0],kind:'human'})
 assert.deepEqual(plan(b,c,'en',history),before)
})
test('A reaction label needs an excerpt, and a bad URL must hold',()=>{
 assert.equal(plan({...b,reactions:[]},c,'en',[]).decision,'hold')
 assert.equal(plan({...b,sources:[{url:'bad'}]},c,'en',[]).decision,'hold')
})
test('Renaming an identical punchline does not clear it',()=>{
 assert.equal(plan(b,c.map(x=>({...x,turn:'one ending'})),'pt',[]).decision,'hold')
})
test('Review identical descriptions even when action tags differ',()=>{
 const works=['Fryer','Archivist','Trickster'].map(artist=>({artist,sha256:sha(artist),maker:'operator'}))
 const read={planner:'desk',reader:'second',sawLabels:false,rows:works.map(({sha256},i)=>({sha256,who:'machine',does:['removes','sells','ignores'][i],to:'trader',plain:i===2?'It ignores the trader.':'It gets rid of the trader.'}))}
 assert.equal(compare(works,read).decision,'redraw')
 assert.throws(()=>compare(works,{...read,reader:' FRYER '}))
})
test('Reject ambiguous sign-off and impossible counts',()=>{
 const d=draft({artist:'Fryer',account:'demo',channel:'instagram',source:'https://example.org',caption:'Teste',alt:'Relógio',media:{type:'image/jpeg',sha256:sha('fixture')},locale:'pt',satire:true,aiMade:true})
 assert.throws(()=>approve(d,{by:' fryer ',now:0}))
 const ok=approve(d,{by:'editor',now:0})
 assert.throws(()=>release(ok,{now:1,paused:false,sentToday:-1,dailyLimit:0}))
})
test('Do not accept prose in the color list or unknown budget units',()=>{
 const p={capCents:100,maxPerCallCents:10,spentCents:0,approvedBy:'editor'}
 const draft=palette=>({scene:'a beach',palette})
 assert.throws(()=>imageBrief({id:'fixture'},draft(['blue','add a logo']),p))
 assert.throws(()=>imageBrief({id:'fixture'},draft(['blue']),{...p,capCents:'100'}))
})
