const fs=require('fs'),assert=require('assert/strict'),hash=s=>require('crypto').createHash('sha256').update(s).digest('hex')
const html=fs.readFileSync('Press-12.html','utf8')
assert.equal(hash(html),'2224248fc265f65cdef3832f982ec561c98571b26afd966642eb8d4c730d9585')
const people=Function(html.split('<script>')[1].split('</script>')[0]+';return people')()
const byKin={},seen=new Set()
for(const [i,row] of people.rows.entries()){
 if([6,9,43,3132].includes(i+1))continue
 ;(byKin[row.kin]??=[]).push([hash('resident26/'+(i+1)),i+1])
}
const selection=Object.values(byKin).flatMap((ids,i)=>ids.sort().slice(0,i<4?13:12)).sort((a,b)=>hash('pair'+a[1])<hash('pair'+b[1])?1:-1)
const rows=selection.map(([_,id],i)=>{
 const r=people.rows[id-1],svg=people.render(id)
 assert.equal(svg,people.render(id));assert(!seen.has(hash(svg)))
 seen.add(hash(svg))
 fs.writeFileSync('proof26/r'+(i+1)+'.svg',svg)
 return {resident:id,kin:r.kin,craft:r.craft,coat:r.garment,mask:r.mask||'none',residentHash:hash(svg)}
})
assert.equal(seen.size,100)
fs.writeFileSync('proof26/residents.json',JSON.stringify(rows))
