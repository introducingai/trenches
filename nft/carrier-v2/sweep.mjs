import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {CATALOGUE_REVISION} from '../carrier-v1/catalogue.mjs';
import {carrierFor,decode,unpack} from './carrier.mjs';
import {sha,metadata} from '../carrier-v1/carrier.mjs';
const child=spawn('python3',[fileURLToPath(new URL('../carrier-v1/reader.py',import.meta.url))],{stdio:['pipe','pipe','inherit']});
const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
async function python(wav,manifest){
 const packet=Buffer.concat([Buffer.from(JSON.stringify({length:wav.length,manifest})+'\n'),wav]);
 if(!child.stdin.write(packet))await once(child.stdin,'drain');
 const line=await lines.next();assert(!line.done,'Python reader exited');return JSON.parse(line.value);
}
const result={profile:'strata/0x-carrier/design/2',catalogueRevision:CATALOGUE_REVISION,context:'Local synthetic token identities; no onchain ownership assertion',pairs:4000,records:0,pythonMatches:0,negativeChecks:0,peak:0,kinds:{}};
try {
 for(const kind of ['trench','resident']){
  const art=new Set(),pcm=new Set(),wavHashes=new Set();let totalBytes=0,maxBytes=0,minBytes=Infinity,compressedBytes=0;
  for(let i=1;i<=4000;i++){
   const residentDesign=(i*37)%4000+1;
   const id={chainId:'31337',collection:'0x'+(kind==='trench'?'1':'2').repeat(40),tokenId:String(9000+i),kind,designId:kind==='trench'?i:residentDesign,pairedCollection:'0x'+(kind==='trench'?'2':'1').repeat(40),pairedTokenId:String(9000+i),pairedDesignId:kind==='trench'?residentDesign:i,catalogueRevision:CATALOGUE_REVISION,artworkVersion:kind==='trench'?'trench-3':'gen0-v2',state:'0'};
   const c=carrierFor(id),decoded=decode(c.wav,c.manifest),original=Buffer.from(c.record.image.split(',')[1],'base64');
   assert.equal(decoded.svg,original.toString());
   assert.deepEqual(unpack(c.compressed,c.manifest),c.wav);
   compressedBytes+=c.compressed.length;
   const independent=await python(c.wav,c.manifest);
   assert.deepEqual(independent,{artworkSha256:sha(original),pcmSha256:sha(decoded.pcm)});
   metadata(c.record,c.manifest,'https://example.invalid/'+kind+'/'+i+'.wav');
   // Different external token anchor must fail even if the file is internally consistent.
   const wrong={...c.manifest,identity:{...id,tokenId:String(19000+i)}};
   assert.throws(()=>decode(c.wav,wrong));assert((await python(c.wav,wrong)).error);result.negativeChecks+=2;
   const altered=Buffer.from(c.wav);altered[altered.length-1]^=1;
   assert.throws(()=>decode(altered,c.manifest));assert((await python(altered,c.manifest)).error);result.negativeChecks+=2;
   art.add(c.manifest.artworkSha256);pcm.add(c.descriptor.pcmSha256);wavHashes.add(c.manifest.wavSha256);
   for(let n=0;n<decoded.pcm.length;n+=2)result.peak=Math.max(result.peak,Math.abs(decoded.pcm.readInt16LE(n)));
   totalBytes+=c.wav.length;maxBytes=Math.max(maxBytes,c.wav.length);minBytes=Math.min(minBytes,c.wav.length);result.records++;result.pythonMatches++;
   if(i%1000===0)console.error(kind,i,'verified');
  }
  result.kinds[kind]={records:4000,distinctArtwork:art.size,distinctPCM:pcm.size,distinctFiles:wavHashes.size,minBytes,maxBytes,meanBytes:Math.round(totalBytes/4000),totalBytes,compressedBytes,compressionRatio:compressedBytes/totalBytes};
  assert.equal(art.size,4000);assert.equal(wavHashes.size,4000);
 }
 assert(result.peak<=24000);
 if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result,null,2));
}finally{child.stdin.end();child.kill();}
