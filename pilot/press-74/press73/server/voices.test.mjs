import test from 'node:test'
import assert from 'node:assert/strict'
import {direct,designMessages} from './direct.mjs'
const v=globalThis.MemeVoice
const profile={role:'Vandal',lang:'pt',tone:'feral'}
const b={...profile,topic:'wedding'}
const scene=v.make(b)
const env={MS_MODEL:'model',MS_API_KEY:'fake',MS_ENDPOINT:'https://example.org/chat'}
const mock=(doc)=>async()=>({ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify(doc)}}]})})
test('All eight artists deliver bilingual editable boards across topics, custom lines and tones',()=>{
  assert.equal(new Set(v.names).size,8)
  for(const role of v.names)for(const lang of ['en','pt'])for(const topic of ['wedding','deal','my first rug']){
    assert.ok(v.bio(role,lang))
    const takes=new Set()
    for(const tone of ['dry','feral','retro'])for(const take of [0,1,2]){
      const request={role,lang,topic,tone,take}
      const a=v.check(v.make(request))
      takes.add(JSON.stringify(a));assert.ok(a.layers.some(l=>l.kind==='text'))
      assert.deepEqual(a,v.make(request))
      const custom='one! 💀\nmy own words'
      const c=v.check(v.make({...request,custom}))
      assert.ok(c.layers.some(l=>l.value===custom))
    }
    assert.ok(takes.size>=6)
  }
})
test('The CLI transmits only the requested Resident’s approved language and validates the return',async()=>{
  const taste=[{...profile,scene},{...profile,role:'Trickster',scene},{...profile,lang:'en',scene}]
  const messages=designMessages(b,taste)
  assert.deepEqual(JSON.parse(messages[1].content).examples,[taste[0]])
  assert.deepEqual(await direct(b,taste,env,mock(scene)),scene)
  for(const data of [{abstain:true},{...scene,url:'external'},{...scene,layers:[{kind:'image',value:'external',x:0,y:1,angle:0,size:280}]},{...scene,layers:scene.layers.map(l=>({...l,x:Infinity}))}]){
    await assert.rejects(direct(b,[],env,mock(data)))
  }
  await assert.rejects(direct(b,[],{...env,MS_ENDPOINT:'http://example.org'},mock(scene)))
  await assert.rejects(direct(b,Array(9).fill(taste[0]),env,mock(scene)))
})
test('The free-topic editor can reuse the local office props and distinguish a fee from an outage',()=>{
  const findImage=topic=>v.check(v.make({...profile,topic})).layers.find(a=>a.kind==='image').value
  assert.equal(findImage('tx fees went up'),'office:gas-pump')
  assert.equal(findImage('exchange offline'),'office:error-popup')
  assert.equal(findImage('agente bot de IA'),'react2')
})
