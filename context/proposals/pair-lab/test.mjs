import assert from 'node:assert/strict'
import {encode,decode,run,pair} from './lab.mjs'
const {rows}=run()
assert.deepEqual(rows,run().rows)
assert.notEqual(rows[0].code,run('second').rows[0].code)
assert.equal(new Set(rows.map(r=>r.code)).size,4000)
const count=f=>rows.filter(f).length
for(const c of ['vandal','captionist','splicer','billposter']){
 assert.equal(count(r=>r.craft===c),1000)
 assert.equal(count(r=>r.craft===c&&r.kind==='special-placeholder'),6)
}
for(const k of ['anvil','crest','fan','dome','heart','cowl','spire','hook'])
 assert.equal(count(r=>r.kin===k),['spire','hook'].includes(k)?320:560)
for(const [i,r] of rows.entries()){
 assert.equal(r.home,i+1)
 assert.equal(encode(decode(r.code)),r.code)
 assert.equal(r.ore,Number(Boolean(r.mineral)))
 assert.notEqual(r.kin,r.donorKin)
}
const lobo=rows[5],graft=rows[8]
assert.equal(lobo.lines,'rings'); assert.equal(graft.lines,'fractured')
assert.equal(rows[42].lines,'tines');assert.equal(rows[3131].lines,'squares')
for(const change of [{garment:'poncho'},{donor:4},{ore:2},{disc:'absent',field:'night',kin:'hook'},
 {overlay:'sash'},{print2:'paste'},{toolIndex:5},{markings:'brow'}])
 assert.throws(()=>encode({...lobo,...change}))
assert.throws(()=>encode({...graft,mask:'toothgrill'}))
assert.throws(()=>decode('ffffffffffffffff'))
assert.throws(()=>decode('0000000000000200'))
assert.throws(()=>pair(4001,graft))
console.log('PASS • round trip, quotas, founders, repeatability, invalid combinations and malformed codes')
