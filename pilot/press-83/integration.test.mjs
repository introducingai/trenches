import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plan} from './plan.mjs'
import {imageBrief} from './imagebrief.mjs'
const f=JSON.parse(readFileSync(new URL('./fixtures/stories.json',import.meta.url)))
function run(exploreEvery){return plan(f.brief,f.candidates,'pt',[],{exploreEvery})}
test('reject invalid exploration intervals before selection',()=>{
  for(const n of [0,-1,1.25,Infinity,null,'5',NaN,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>run(n),/exploreEvery/)
  assert.equal(run(5).decision,'draw')
  assert.deepEqual(run(5),run(undefined))
  assert.equal(run(1000).decision,'draw')
})
test('cost amounts use the same safe integer unit as the cap',()=>{
 const call=(options)=>imageBrief({id:'a'},{scene:'empty field',palette:['bone']},{approvedBy:'Curator',capCents:Number.MAX_SAFE_INTEGER,spentCents:0,maxPerCallCents:1,...options})
 assert.equal(call({}).reserveCents,1)
 for(const k of ['spentCents','maxPerCallCents'])assert.throws(()=>call({[k]:Number.MAX_SAFE_INTEGER+1}),/Unknown cost/)
})
