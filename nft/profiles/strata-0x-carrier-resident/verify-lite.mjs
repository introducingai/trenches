// Transport vector only. The four-point calibration path is intentionally synthetic.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
export function encodeLite(interleaved) {
  if (interleaved.length !== 1024) throw new RangeError('Expected 512 stereo frames');
  const wav = Buffer.alloc(2092);
  wav.write('RIFF'); wav.writeUInt32LE(2084,4); wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(2,22);
  wav.writeUInt32LE(48000,24); wav.writeUInt32LE(192000,28);
  wav.writeUInt16LE(4,32); wav.writeUInt16LE(16,34);
  wav.write('data',36); wav.writeUInt32LE(2048,40);
  for (let i=0;i<interleaved.length;i++) {
    const sample=interleaved[i];
    if (!Number.isInteger(sample) || Math.abs(sample)>26214) throw new RangeError('Invalid trace coordinate');
    wav.writeInt16LE(sample,44+2*i);
  }
  return wav;
}
const points=[-12000,0,0,12000,12000,0,0,-12000];
const trace=Array.from({length:1024},(_,i)=>points[i%8]);
const digest=createHash('sha256').update(encodeLite(trace)).digest('hex');
assert.equal(digest,'dafc86013ec24770f390f2b3b3cdbb6bb56eb41ee5aeeca7aae792eb9391a052');
console.log(digest);
