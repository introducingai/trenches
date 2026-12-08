import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {carrierFor,decode,unpack,scoreFor,scorePCM} from './carrier.mjs';
const pair=JSON.parse(readFileSync(new URL('../carrier-v1/example-pair.json',import.meta.url)));
test('both v2 carriers reconstruct exactly from bounded compressed transport',()=>{
 for(const id of pair){const c=carrierFor(id);assert.deepEqual(unpack(c.compressed,c.manifest),c.wav);assert.equal(decode(c.wav,c.manifest).svg,Buffer.from(c.record.image.split(',')[1],'base64').toString());
  assert(c.compressed.length<c.wav.length);
  assert.throws(()=>unpack(c.compressed,{...c.manifest,transport:{...c.manifest.transport,decodedBytes:10}}));
  const bad=Buffer.from(c.compressed);bad[bad.length-1]^=1;assert.throws(()=>unpack(bad,c.manifest));
  assert.throws(()=>decode(c.wav,{...c.manifest,identity:{...id,tokenId:'99'}}));
 }
});
test('trait score is reproducible and responds to actual artwork traits',()=>{
 const c=carrierFor(pair[1]),score=scoreFor(c.record);assert.deepEqual(scorePCM(score),decode(c.wav,c.manifest).pcm);
 const changed=structuredClone(score);changed.find(s=>s.trait==='Clothing').value='Different garment';assert.notDeepEqual(scorePCM(changed),scorePCM(score));
 const other=carrierFor({...pair[1],tokenId:'99'});assert.equal(other.descriptor.pcmSha256,c.descriptor.pcmSha256);assert.notEqual(other.manifest.wavSha256,c.manifest.wavSha256);
});
