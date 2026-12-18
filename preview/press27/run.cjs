const fs=require('fs'),assert=require('assert/strict'),hash=s=>require('crypto').createHash('sha256').update(s).digest('hex')
const html=fs.readFileSync('Press-12.html','utf8')
assert.equal(hash(html),'2224248fc265f65cdef3832f982ec561c98571b26afd966642eb8d4c730d9585')
const people=Function(html.split('<script>')[1].split('</script>')[0]+';return people')()
const ids=fs.readFileSync('proof26/studies.csv','utf8').trim().split('\n').slice(1).map(l=>+l.split(',').at(-6))
const fit=require('./fit.cjs')
let changes=0
ids.forEach((id,i)=>{
 const r=people.rows[id-1],orig=people.render(id),svg=fit(orig,r)
 assert.equal(hash(orig),fs.readFileSync('proof26/studies.csv','utf8').trim().split('\n')[i+1].trim().split(',').at(-1))
 assert.equal(svg,fit(people.render(id),r))
 if(orig!==svg)changes++
 fs.writeFileSync('proof27/r'+(i+1)+'.svg',svg)
})
console.log(changes)
let n=0
people.rows.forEach((r,i)=>{
 if([6,9,43,3132].includes(i+1))return
 const a=people.render(i+1)
 if(fit(a,r)!==a)n++
})
console.log(n)
