import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
import {decodeStill} from './reader.mjs';
import {encoder,rawPacket,profiles} from './encode.mjs';
import {parseOptions,selectedProfiles} from './search.mjs';

test('all filter, layout and RGB transforms preserve exact randomized pixels at row boundaries',async()=>{
  for(const [width,height] of [[1,3],[5,1],[5,3]]) {
    const rgb=Buffer.from(Array.from({length:width*height*3},(_,i)=>(i*113+11)&255));
    for(const color of [0,1,2,3]) {
      const input=Buffer.from(rgb);
      if(color===3) for(let i=0;i<input.length;i+=3) input[i+1]=input[i+2]=input[i];
      const encode=encoder(width,height,input);
      for(let filter=0;filter<6;filter++) for(let layout=0;layout<2;layout++) {
        const image=await decodeStill(encode({color,filter,layout,level:6,strategy:'default'}));
        assert.deepEqual([image.width,image.height],[width,height]);
        assert.deepEqual(Buffer.from(image.rgb),input);
      }
    }
  }
});
test('raw packet and checked malformed/oversized fields',async()=>{
  const raw=rawPacket(1,1,Buffer.from([7,9,99]));
  assert.deepEqual(Array.from((await decodeStill(raw)).rgb),[7,9,99]);
  for(const [offset,value] of [[0,0],[4,255],[8,9],[9,6],[11,12],[15,10]]) {
    const mutated=Buffer.from(raw); mutated[offset]=value;
    await assert.rejects(decodeStill(mutated));
  }
  const short=raw.subarray(0,15); await assert.rejects(decodeStill(short));
  const stream=(data)=>{const h=Buffer.from(raw.subarray(0,16));h[8]=1;h.writeUInt32BE(data.length,12);return Buffer.concat([h,data]);};
  const genuine=deflateSync(Buffer.from([7,9,99]));
  for(const bad of [genuine.subarray(0,-1),Buffer.concat([genuine,Buffer.from([99])]),deflateSync(Buffer.alloc(200000)),deflateSync(Buffer.from([1]))]) {
    await assert.rejects(decodeStill(stream(bad)));
  }
});
test('parallel shard budgets form one complete reproducible permutation',()=>{
  const all=[];
  for(let i=0;i<5;i++) all.push(...selectedProfiles(parseOptions(['--shard',i+'/5'])).map(p=>p.index));
  assert.equal(new Set(all).size,profiles.length);
  assert.equal(all.length,profiles.length);
  assert.deepEqual(selectedProfiles(parseOptions(['--trials','3'])).slice(1),selectedProfiles(parseOptions(['--start','1','--trials','2'])));
});
test('a deterministic worker improves the frozen reference without changing the photograph',async()=>{
  const {loadCorpus,codecDir}=await import('./corpus.mjs');
  const {improve}=await import('./refine.mjs');
  const {readFile}=await import('node:fs/promises'), {join}=await import('node:path');
  const corpus=await loadCorpus(),report=JSON.parse(await readFile(join(codecDir,'results.json'),'utf8'));
  const item=report.clips.find(c=>c.id==='brallier-fold'),photo=corpus.find(c=>c.id===item.id);
  const initial=await readFile(join(codecDir,item.bestPacket));
  const first=await improve(photo,item,initial,'strata-lab-1',64),second=await improve(photo,item,initial,'strata-lab-1',64);
  assert.deepEqual(first.best,second.best);
  assert.ok(first.best.length<initial.length);
});
