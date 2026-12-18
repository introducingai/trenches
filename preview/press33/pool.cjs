const fs=require('fs'),assert=require('assert/strict'),hash=s=>require('crypto').createHash('sha256').update(s).digest('hex')
const html=fs.readFileSync('Press-12.html','utf8')
assert.equal(hash(html),'2224248fc265f65cdef3832f982ec561c98571b26afd966642eb8d4c730d9585')
const people=Function(html.split('<script>')[1].split('</script>')[0]+';return people')()
const m=require('../press32/lab.cjs')
const trenches=m.draw24(2401).map(n=>{const v=m.variation(n),{t,s}=m.read24(n);return {code:n,...t,...s,...v,family:t.layout%4}})
assert.equal(new Set(trenches.map(r=>r.code)).size,4000)
assert.equal(people.rows.length,4000)
fs.writeFileSync('proof33/pool.json',JSON.stringify([people.rows,trenches]))
const fit=require('../press28/fit.cjs')
const seen=new Map(),groups=new Map()
for(let i=1;i<=4000;i++){
 if([6,9,43,3132].includes(i))continue
 const svg=fit(people.render(i),people.rows[i-1])
 fs.writeFileSync("proof33/"+i+".svg",svg)
 const body=svg.split('<g id="costume">')[1]?.split('<g id="trade">')[0]
 assert(body)
 for(const [map,str] of [[seen,svg],[groups,body]]){
 const k=hash(str)
 if(!map.has(k))map.set(k,[])
 map.get(k).push(i)
 }
}
for(const [k,m] of [['portrait',seen],['costume',groups]]){
const a=[...m.values()].sort((a,b)=>b.length-a.length)
console.log(k,m.size,a.filter(g=>g.length>1).flat().length,a[0].length,a[0].slice(0,6))
fs.writeFileSync('proof33/'+k+'-groups.json',JSON.stringify(a.filter(g=>g.length>1)))
}
