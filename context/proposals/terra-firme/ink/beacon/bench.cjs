const fs=require('node:fs'), z=require('node:zlib'), assert=require('node:assert/strict')
const {hash,lobo,coast}=require('./render.cjs')
const recipe=Buffer.from('535450310600010c0c0004aa0e8d028004ec317b18ec297b18ec293d229af93d229af9331fcdd0331fcdd014e6a4dc14e6a4dc14dee12e14dee12eaee7ec31aee7522ce6f671e0eafa39e0d7fb39e02e076ae020087ce9200851ead20751ea6b047fea7703562477034b259d03a420481d522577035401540151ea2008430d430d39e03e04a206a20639e0edfaa206430d','hex')
const dome=fs.readFileSync(fs.existsSync('Dome.svg')?'Dome.svg':'../Dome.svg')
const source=fs.readFileSync('render.cjs')
const pack=Buffer.concat([Buffer.from('LOB1'),...[source,dome,recipe].flatMap(b=>{
 const n=Buffer.alloc(4);n.writeUInt32BE(b.length);return [n,b]
})])
const br=b=>z.brotliCompressSync(b,{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}})
const baseline=br(pack)
function verify(b){
 assert(b.length<=baseline.length,'over budget')
 const {buffer,engine}=z.brotliDecompressSync(b,{maxOutputLength:pack.length,info:true})
 assert.equal(engine.bytesWritten,b.length,'trailing data')
 assert(buffer.equals(pack),'source changed')
 return baseline.length-b.length
}
assert.equal(verify(baseline),0)
assert.throws(()=>verify(baseline.subarray(0,-1)))
assert.throws(()=>verify(br(Buffer.alloc(pack.length))))
assert.throws(()=>verify(br(Buffer.alloc(pack.length+1))))
assert.throws(()=>verify(Buffer.concat([baseline,Buffer.of(1)])))
const report={}
function measure(name,b){
 const compressed=br(b)
 assert(z.brotliDecompressSync(compressed).equals(b))
 report[name]={bytes:b.length,gzip9:z.gzipSync(b,{level:9}).length,br11:compressed.length,sha256:hash(b)}
}
measure('LOB1',pack)
for(const [name,draw,digest] of [
 ['Lobo',()=>lobo(dome.toString()),'5182b1d06a51018ac27c174b8b6bf6b94258cc614544894f4ec1b23294ef946a'],
 ['Beacon',()=>coast(recipe),'0cc11b95887f1754f2c9484fa2138d5d8dfb30e0744c1f0ca829cb8bd2fd8c9e']
]){
 const art=Buffer.from(draw())
 assert.equal(hash(art),digest);assert.equal(hash(draw()),digest)
 measure(name,art);fs.writeFileSync(name+'.svg',art)
}
if(process.argv[2]){
 const fd=fs.openSync(process.argv[2],'r'), buf=Buffer.alloc(baseline.length+1)
 const n=fs.readSync(fd,buf);fs.closeSync(fd)
 const saved=verify(buf.subarray(0,n))
 console.log(saved?'Improvement':'Tie',saved,'bytes saved')
}
console.table(report)
fs.writeFileSync('bench.json',JSON.stringify(report,null,2))
fs.writeFileSync('beacon.br',baseline)
