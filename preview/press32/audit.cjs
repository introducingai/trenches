const m=require('./lab.cjs'),history=require('./history.cjs'),assert=require('assert/strict')
const codes=m.draw24(2401),counts={}
assert.equal(codes.length,4000)
for(const n of codes){
 const v=m.variation(n)
 for(const bank of [0,1])for(const crop of [0,1,2])
 assert.equal(history(n,{...v,bank,crop}).trace,v.trace)
 ;(counts[v.trace]??=[0,0])[v.bank]++
}
for(const k of ['Ruins','Uninhabited'])assert(counts[k].every(x=>x>0))
console.log(counts)
