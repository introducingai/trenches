const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),draw=require('./art.cjs')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
function read(f,d){const s=fs.readFileSync(f,'utf8');assert.equal(hash(s),d);return s}
const src=read('Dome.svg','3f93dab464af5cb931d2bda3c1bb8ed43a5f839374111b6a20893508e4741bb3')
const pinned={6:read('6p.svg','670eefa6b3ef05ff665b4c356b03f056184f53c854bcd835bfb60a328733ba8f'),9:read('9p.svg','0b116e57efca43e3fb0663c6b5741829e299f0a4d7f15a49aee4de5d2ded992f')}
const {rows}=JSON.parse(read('Run01/fixtures.json','305d7d49623858b709a80de58a09e2274737a9b084219490f0c6baabd11aae53'))
const dir=process.argv[2]||'proofs'
fs.mkdirSync(dir,{recursive:true})
const seen=new Set(),manifest=[]
for(const {ticket:id,resident:g} of rows){
 const svg=pinned[id]||draw(g,src)
 assert(!/NaN|undefined/.test(svg))
 const digest=hash(svg)
 seen.add(digest)
 fs.writeFileSync(dir+'/'+id+'.svg',svg)
 manifest.push({id,sha256:digest,bytes:Buffer.byteLength(svg),fixture:g})
}
fs.writeFileSync(dir+'/index.json',JSON.stringify(manifest))
console.log(seen.size,Math.max(...manifest.map(x=>x.bytes)))
