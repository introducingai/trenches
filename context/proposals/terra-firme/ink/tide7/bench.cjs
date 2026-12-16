const fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict')
const {lobo,coast,survey,hash,print}=require('./render.cjs')
const {graft,suture}=require('./graft.cjs')
const read=f=>fs.readFileSync(f)
const six=Buffer.from('535450310600010c0c0004aa0e8d028004ec317b18ec297b18ec293d229af93d229af9331fcdd0331fcdd014e6a4dc14e6a4dc14dee12e14dee12eaee7ec31aee7522ce6f671e0eafa39e0d7fb39e02e076ae020087ce9200851ead20751ea6b047fea7703562477034b259d03a420481d522577035401540151ea2008430d430d39e03e04a206a20639e0edfaa206430d','hex'),nine=Buffer.from('53545031090000086d0000f20f6b02650448313de3df2c71dd85d471ddb8ce53e1b8cea21d8cd28f2229298f224831361ef7f3290b1af53c0bfef4df0b11f6190c75f6140d66f77f0d4bf7230ee1f7550e3df8140f30f9a70ffdf845107ef9a21079f9c2117efa541224fae0121dfb761397fa941420fbf11466fbde15f0fb3a167cfb491717fc851742fc52188afd64191afe1219b8fe3019b5feac18c3ff5418ccffbc17f20045172b01c216cf01a916c60318155504091580047e14260576144a05e613c005d61383062013290717137c078c12b0090412060a92115f0c1f11d10d4d10300d8c0f430df30eaf0ca80ee50caa0d4b0c6f0d1a0c890cac0b4c0cf70bb80bcd0a0e0a190b8e09900a3109420a5208b9090b081d0a86073a09d1069e094c06bd0896051b091005a308ab04a5082404220870037a08ea0228085a029b06a501a40637018a05e50068055600c4044100360475ffa2032cff9c033cfe010300fe380302fda702b1fce102acfb1c02edfa750262faea010ffab70115f93c01a6f847019bf7c40036f7db0099f60500bbf531001cf5a3ffcef4a5ffb5f311ff6af3ecfed7f2afff09f26dff71f1d7ff18f1d7ff19f06f00d7ef9400dbee3001a3ee4c01beede60182edc201e9ec79026fec4802d1ebcf027beb1103cee9c80239e9','hex')
const dome=read(fs.existsSync('Dome.svg')?'Dome.svg':'../Dome.svg')
const base=[read('render.cjs'),dome,six]
function pack(parts){
 return Buffer.concat([Buffer.from('TID7'),...parts.flatMap(b=>{
 let size=Buffer.alloc(4);size.writeUInt32BE(b.length);return [size,b]})])
}
const br=b=>z.brotliCompressSync(b,{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}})
const full=pack([...base,read('graft.cjs'),nine]),baseline=br(full)
function score(b){
 assert(b.length<=baseline.length)
 const {buffer,engine}=z.brotliDecompressSync(b,{info:true,maxOutputLength:full.length})
 assert.equal(engine.bytesWritten,b.length);assert(buffer.equals(full))
 return baseline.length-b.length
}
assert.equal(score(baseline),0)
for(let bad of [br(Buffer.alloc(full.length)),br(Buffer.alloc(full.length+1)),baseline.subarray(0,-1),Buffer.concat([baseline,Buffer.of(0)])])assert.throws(()=>score(bad))
const expected=Object.fromEntries(read('expected.txt').toString().trim().split('\n').map(line=>line.split(/\s+/).reverse()))
const art=[],small=[]
for(const [i,b] of [[6,six],[9,nine]]){
 assert.throws(()=>survey(b.subarray(0,-1)))
 for(let zoom of [true,false])require('./verify.cjs')(b,zoom)
 const draw=()=>[print(i===6?lobo(dome.toString()):graft()),print(i===6?coast(b):suture(b)),survey(b),print(i===6?coast(b,true):suture(b,true))]
 const surface=print(i===6?coast(b,false,false):suture(b,false,false))
 assert.equal(hash(surface),expected[i+'s.svg']);fs.writeFileSync(i+'s.svg',surface)
 const compact=print(i===6?lobo(dome.toString()):graft(),true)
 assert(Buffer.byteLength(compact)<=24000)
 assert(!/opacity|gradient|filter=|<image/i.test(compact))
 assert.equal(hash(compact),expected[i+'p.svg'])
 fs.writeFileSync(i+'p.svg',compact)
 small.push(Buffer.from(compact))
 const first=draw();assert.deepEqual(first,draw())
 first.forEach((s,j)=>{
 const name=i+['a','b','-plan','c'][j]+'.svg'
 assert.equal(hash(s),expected[name]);fs.writeFileSync(name,s);art.push(Buffer.from(s))})
}
const report={}
const primary=art.filter((_,i)=>i%4!==3)
const reduced=primary.map((b,i)=>i%3?b:small[i/3])
for(let [name,b] of Object.entries({first:pack(base),both:full,outputs:pack(primary),compact:pack(reduced)})){
 const c=br(b);assert(z.brotliDecompressSync(c).equals(b))
 report[name]={bytes:b.length,br:c.length,sha256:hash(b)}
}
console.table(report)
if(process.argv[2]){
 const fd=fs.openSync(process.argv[2],'r'),b=Buffer.alloc(baseline.length+1)
 try{const n=fs.readSync(fd,b);console.log('Bytes saved',score(b.subarray(0,n)))}finally{fs.closeSync(fd)}
}
fs.writeFileSync('tide.br',baseline);fs.writeFileSync('report.json',JSON.stringify(report,null,2))
