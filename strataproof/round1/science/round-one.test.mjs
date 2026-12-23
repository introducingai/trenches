import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {roundOneSpec,fixtureFrames,rgbaFrames,encodeClip,decodeClip,makeEntry,verifyEntry} from './round-one.mjs';

const rgb=Buffer.from('000000fffaff','hex');
function clip(w,h,f,ops) {return Uint8Array.of(83,80,1,w,h,f,8,2,...rgb,...ops);}
test('literal, greedy temporal and bounded shortest path exactly match all 36 RGBA frames',async()=>{
  for(const [strategy,size] of [['literal',28176],['starter',5394],['search',2635]]) {
    const r=await verifyEntry(makeEntry(strategy)); assert.equal(r.totalBytes,size);
    for(const input of roundOneSpec.clips) {
      const {indices,paletteRGB}=decodeClip(encodeClip(input.id,strategy));
      assert.deepEqual(indices,fixtureFrames(input.id));
      const rgba=rgbaFrames(indices,paletteRGB);
      const sha=createHash('sha256').update(rgba).digest('hex');assert.equal(sha,input.rgbaSha256);
      const frames=new Set();
      for(let i=0;i<roundOneSpec.frameCount;i++) {
        const start=i*32*24*4;
        frames.add(createHash('sha256').update(rgba.subarray(start,start+32*24*4)).digest('hex'));
      }
      assert(frames.size>5);
    }
  }
});
test('checksum of ordered manifest dimensions/timing and RGBA hashes identifies the corpus',()=>{
  const h=createHash('sha256').update('strata.motion.corpus/1\0');
  for(const c of roundOneSpec.clips) {
    h.update(Uint8Array.of(roundOneSpec.width,roundOneSpec.height,roundOneSpec.frameCount,roundOneSpec.fps));
    h.update(Buffer.from(c.rgbaSha256,'hex'));
  }
  assert.equal(h.digest('hex'),roundOneSpec.corpusSha256);
});
test('explicit literals, repetition, temporal backreference and overlapping distance copy',()=>{
  const file=clip(4,1,2,[0,1,0xc2,0,1,0x83]);
  assert.deepEqual([...decodeClip(file).indices],[1,1,1,1,1,1,1,1]);
  assert.deepEqual([...decodeClip(clip(2,1,1,[0x41,0])).indices],[0,0]);
});
test('malformed profiles terminate with an error',()=>{
  const bad=[
    [4,1,1,[0x83]],           // temporal copy has no preceding frame
    [4,1,1,[0xc3,0,0]],       // zero distance
    [4,1,1,[0xc3,0,1]],       // distance exceeds output cursor
    [4,1,1,[0,0,0xc2,1]],     // truncated distance
    [4,1,1,[0x44,0]],         // cross-frame run
    [4,1,1,[0x43,2]],         // invalid palette
    [4,1,1,[3,0,1]],          // incomplete literals
    [4,1,1,[3,0,1,2,0]],      // invalid literal
    [4,1,1,[0x43,0,0]],       // trailing bytes
    [4,1,1,[0x42,1]],         // incomplete frame
    [0,1,1,[0,0]], [65,1,1,[0,0]], [4,1,0,[0,0]]
  ];
  for(const args of bad)assert.throws(()=>decodeClip(clip(...args)));
  assert.throws(()=>decodeClip(new Uint8Array(32769)));
});
test('right timing, ordered clips, corpus outputs, byte bounds and strict lower hex all matter',async()=>{
  const original=makeEntry('search');
  const mutate=fn=>{const c=structuredClone(original);fn(c);return c;};
  await assert.rejects(verifyEntry(mutate(c=>{c.clips.reverse();})));
  await assert.rejects(verifyEntry(mutate(c=>{c.clips[1].hex=c.clips[1].hex.toUpperCase();})));
  await assert.rejects(verifyEntry(mutate(c=>{c.clips[0].hex='00'.repeat(32769);})));
  await assert.rejects(verifyEntry(mutate(c=>{c.clips[0].hex=c.clips[0].hex.slice(0,12)+'0f'+c.clips[0].hex.slice(14);})),/timing/);
  await assert.rejects(verifyEntry(mutate(c=>{c.clips[0].hex=c.clips[0].hex.slice(0,16)+'ff'+c.clips[0].hex.slice(18);})),/pixels/);
  await assert.rejects(verifyEntry(mutate(c=>{c.code='unknown';})));
});
test('equivalent palette permutations are admitted; score and entry digest use byte payloads',async()=>{
  const entry=makeEntry('literal'), original=await verifyEntry(entry);
  const modified=Buffer.from(entry.clips[0].hex,'hex');
  const first=Buffer.from(modified.subarray(8,11));
  modified.copy(modified,8,11,14); first.copy(modified,11);
  for(let p=8+modified[7]*3;p<modified.length;) {
    const length=modified[p++]+1;
    for(let j=0;j<length;j++,p++) if(modified[p]<2) modified[p]=1-modified[p];
  }
  entry.clips[0].hex=modified.toString('hex');
  const verified=await verifyEntry(entry);
  assert.equal(verified.totalBytes,original.totalBytes);assert.notEqual(verified.entrySha256,original.entrySha256);
});
