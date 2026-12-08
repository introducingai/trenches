import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeLite} from './verify-lite.mjs';
test('incomplete coordinates cannot silently become a silent carrier',()=>{
 assert.throws(()=>encodeLite(new Array(1024)),/Invalid trace coordinate/);
 const missing=Array(1024).fill(0);delete missing[511];
 assert.throws(()=>encodeLite(missing),/Invalid trace coordinate/);
 for(const value of [undefined,NaN,Infinity,1.5,26215,-26215]){
  const points=Array(1024).fill(0);points[513]=value;
  assert.throws(()=>encodeLite(points),/Invalid trace coordinate/);
 }
 assert.throws(()=>encodeLite(new Int16Array(1023)),/512 stereo frames/);
});
test('complete typed coordinates preserve stereo order and limits',()=>{
 const points=new Int16Array(1024);points[0]=-26214;points[1]=26214;
 const wav=encodeLite(points);
 assert.equal(wav.length,2092);assert.equal(wav.readInt16LE(44),-26214);assert.equal(wav.readInt16LE(46),26214);
});
