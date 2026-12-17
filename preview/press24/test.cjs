const m=require('./lab.cjs'),fs=require('fs'),assert=require('assert/strict'),sha=x=>require('crypto').createHash('sha256').update(x).digest('hex')
const base=require('../press23/lab.cjs')
const check=fs.readFileSync('press23/expected.txt','utf8')
const orig=fs.readFileSync('press22/expected.txt','utf8')
for(const r of base.recipes)assert(orig.includes(sha(base.render(r))+'  samples/'+r.id+'.svg'))
for(const [i,n] of base.examples.entries())assert(check.includes(sha(base.plate(n))+'  out/'+i+'.svg'))
console.log('8 originals and 16 prior studies reproduced')
const valid=base.catalogue().flat()
for(const n of valid)for(let i=0;i<64;i++){
 const x=n*64+i,{t,s}=m.read24(x)
 assert.equal(m.code24(t,s),x)
}
for(const x of [-1,NaN,1.2,base.limit*64])assert.throws(()=>m.read24(x))
for(let layout=0;layout<8;layout++){
 for(let i=0;i<64;i++){
 const {t,s}=m.read24(Math.floor(m.examples[2*layout]/64)*64+i)
 const p=m.plan(t,s)
 assert(Array.isArray(p.route)&&p.route.length>=3)
 for(let j=1;j<p.route.length;j++){
 const [a,b]=p.route[j-1],[u,v]=p.route[j]
 assert(u[1]>a[1]&&v[1]>b[1])
 for(const [A,B,C] of [[a,b,u],[u,a,v],[b,v,a],[v,u,b]]){
 const area=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])
 assert(area>0,JSON.stringify({layout,i,j,area}))
 }
 }
 }
}
const rows=m.draw24(2401)
assert.equal(new Set(rows).size,4000)
assert.deepEqual(rows,m.draw24(2401))
const counts={},table=[]
for(const code of rows){
 const {t,s}=m.read24(code),names={}
 for(const [k,v] of Object.entries({...t,...s})){
 const name=(m.axes[k]||m.struct[k])[v]
 names[k]=name
 counts[k]??={}
 counts[k][name]=(counts[k][name]||0)+1
 }
 table.push({code,...names})
}
fs.mkdirSync('plates',{recursive:true})
fs.writeFileSync('plates/sample.csv',[Object.keys(table[0]),...table.map(Object.values)].map(r=>r.join(',')).join('\n')+'\n')
fs.writeFileSync('plates/counts.json',JSON.stringify(counts,null,2))
console.log('512 profile checks,',valid.length*64,'code round trips')
const seen=new Set()
for(const [i,n] of m.examples.entries()){
 const v=m.plate(n)
 assert(!/NaN|undefined|Infinity|<image|<script/.test(v))
 const h=sha(v)
 assert(!seen.has(h));seen.add(h)
 assert.equal(h,sha(m.plate(n)))
 fs.writeFileSync('plates/'+i+'.svg',v)
}
console.log('16 deterministic examples')
