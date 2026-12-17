const m=require('../press24/lab.cjs'),fs=require('fs'),assert=require('assert/strict')
const rows=JSON.parse(fs.readFileSync('proof25/rows.json'))
assert.equal(new Set(rows.map(r=>r.code)).size,100)
assert.equal(new Set(rows.map(r=>r.family)).size,4)
for(const r of rows){
 assert.equal(rows.filter(p=>p.family===r.family).length,25)
 const {t,s}=m.read24(r.code)
 assert.equal(m.code24(t,s),r.code)
 if(m.plate(r.code)!==fs.readFileSync('proof25/'+r.study+'.svg','utf8'))throw Error(r.study)
}
console.log('100 repeat renders matched')
