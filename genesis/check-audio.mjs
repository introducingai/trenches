import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {verifyDesignWave} from './verify-design-wave.mjs';
import {checkCS04} from './carrier/check-cs04.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const expected = {
  trench:['trench',3132,true], console:['resident',744,true],
  graft:['resident',null,false], avozinha:['resident',null,false], lobo:['resident',null,false], comb:['trench',43,false],
  traverse:['trench',9,false], court:['trench',6,false],
};
function file(key,name){return readFileSync(new URL('./public/'+key+'/'+name,import.meta.url));}
function bundle(key) {
  return {key, m:JSON.parse(file(key,'manifest.json')), svg:file(key,'plate.svg'),
    table:file(key,'trace.bin'), wav:file(key,'carrier.wav')};
}
async function verify({key,m,svg,table,wav}) {
  const [kind,id,bound]=expected[key];
  assert.equal(m.kind,kind); assert.equal(m.studyKey,key); assert.equal(m.designId,id);
  assert.equal(m.releaseStatus,'unsigned proposal'); assert.equal(m.releaseNumber,null);
  assert.equal(m.points,512); assert.equal(m.sampleFrames,49152); assert.equal(m.sourceWidth,1024);
  assert.equal(m.sourceHeight,1024); assert.equal(m.sampleRate,48000); assert.equal(m.amplitude,24576);
  assert.equal(m.artFile,'plate.svg');assert.equal(m.artMimeType,'image/svg+xml');
  if(bound) checkCS04(wav,svg,table,m);
  else await verifyDesignWave(wav,m,sha(svg),table);
  assert.equal(m.artSha256,sha(svg));assert.equal(m.wavSha256,sha(wav));assert.equal(m.traceTableSha256,sha(table));
  assert.equal(m.artBytes,svg.length);assert.equal(m.wavBytes,wav.length);
  assert.equal(m.inputSha256,sha(file(key,'inputs.json')));
  assert.ok(m.recipeBytes>0 && m.recipeBytes<=(kind==='trench'?512:8192));
}
const bundles=Object.keys(expected).map(bundle);
let rejections=0;
for(const record of bundles){
  await verify(record);
  const {key,m,wav}=record;
  const locations=m.binding==='unissued-design' ? [4,12,20,36,44,48,80,112,2160,2168,2491,wav.length-1] :
    [4,20,44+35,44+36,44+87,44+88,44+92,44+124,44+156,44+188,44+220,44+2268,2422,wav.length-2];
  for(const byte of locations){
    const bad=Buffer.from(wav);bad[byte]^=1;
    await assert.rejects(verify({...record,wav:bad}));
    rejections++;
  }
  for(const field of ['chainId','tokenId','collection']){
    await assert.rejects(verify({...record,m:{...m,[field]:field==='collection'?'0x'+'3'.repeat(40):'8'}}));
    rejections++;
  }
  for(const other of bundles.filter(x=>x!==record)){
    for(const field of ['svg','table','wav','m']){
      await assert.rejects(verify({...record,[field]:other[field]}));rejections++;
    }
  }
  console.log(key, m.profile, sha(wav), '49152 stereo frames');
}
console.log(bundles.length+' plates, '+bundles.length*49152+' verified frames, '+rejections+' rejected cases');
