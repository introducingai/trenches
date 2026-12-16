const fs=require('node:fs'),assert=require('node:assert/strict'),hash=s=>require('node:crypto').createHash('sha256').update(s).digest('hex')
const scripts=fs.readFileSync(process.argv[2],'utf8').split('<script>').slice(1).map(x=>x.split('</script>')[0])
const api=Function(scripts[0]+';return {people,land,record,scene,Fry}')()
const old=JSON.parse(fs.readFileSync('proofs/index.json'))
const seen=new Set(),types={},forms={}
let conflicts=0,max=0,changed=0
for(let id=1;id<=4000;id++){
 const {g,t,e,market}=api.record(id)
 assert.equal(api.people.rows[id-1].trench,id)
 if(market.resident.toLowerCase()!==g.craft)conflicts++
 const art=api.people.render(id),h=hash(art)
 if(h!==old[id-1].sha256){changed++;assert(![6,9,3132,43].includes(id))}
 assert(!/undefined|NaN/.test(art)&&Buffer.byteLength(art)<=24576)
 assert.equal((art.match(/#(?:F24723|ED4729)/ig)||[]).length,1)
 seen.add(h);max=Math.max(max,Buffer.byteLength(art))
 types[g.garment]=(types[g.garment]||0)+1
 forms[t.form]=(forms[t.form]||0)+1
 if(id<=10||id===3132||id===43||id===4000){
  const scene=api.scene(id,'Test',1)
  assert.equal(scene.nodes.length,3)
  assert.equal(Buffer.from(scene.nodes[1].assetUrl.split(',')[1],'base64').toString(),art)
 }
}
assert.equal(seen.size,4000)
console.log({max,conflicts,changed,types,forms})
