import {gzipSync,gunzipSync} from 'node:zlib';
import {carrierFor as baseCarrier} from '../carrier-v1/catalogue.mjs';
import {sha,decode as readCarrier} from '../carrier-v1/carrier.mjs';
export const PROFILE='strata/0x-carrier/design/2';
// Integer triangle oscillator; exact across JS runtimes, no floating-point sine table.
const triangle=p=>{p=((p%4096)+4096)%4096;return p<1024?p*32:p<3072?65536-p*32:p*32-131072;};
export function scoreFor(record){
 return record.attributes.map(a=>({trait:a.trait_type,value:String(a.value)}));
}
export function scorePCM(score){
 if(!Array.isArray(score)||!score.length||score.length>32)throw Error('Invalid trait score');
 const voices=score.map(item=>{
  if(typeof item.trait!=='string'||typeof item.value!=='string'||!item.trait||item.trait.length>128||item.value.length>512)throw Error('Invalid score voice');
  const seed=Buffer.from(sha(JSON.stringify(item)),'hex');
  return {frequency:(2+seed[0]%12)*8,harmonic:2+seed[1]%4,amplitude:3000+seed[2]*8,pan:64+seed[3]%129};
 });
 const pcm=Buffer.alloc(196608);
 // Twelve short notes expose the trait sequence; next voice supplies a quieter harmony.
 for(let block=0;block<12;block++){
  const index=Math.floor(block*voices.length/12),a=voices[index],b=voices[(index+1)%voices.length];
  for(let i=0;i<4096;i++){
   const envelope=Math.min(256,i,4095-i);
   const note=Math.trunc((triangle(i*a.frequency)+Math.trunc(triangle(i*a.frequency*a.harmonic)/3))*a.amplitude/43692);
   const harmony=Math.trunc(triangle(i*b.frequency)*1100/32768);
   const l=Math.trunc((note*a.pan/192+harmony)*envelope/256);
   const r=Math.trunc((note*(256-a.pan)/192-harmony)*envelope/256);
   pcm.writeInt16LE(l,(block*4096+i)*4);pcm.writeInt16LE(r,(block*4096+i)*4+2);
  }
 }
 return pcm;
}
function chunk(tag,bytes){const h=Buffer.alloc(8);h.write(tag);h.writeUInt32LE(bytes.length,4);return Buffer.concat([h,bytes,Buffer.alloc(bytes.length%2)]);}
export function carrierFor(binding){
 const c=baseCarrier(binding),svg=Buffer.from(c.record.image.split(',')[1],'base64');
 const score=binding.kind==='resident'?scoreFor(c.record):null;
 const original=readCarrier(c.wav,c.manifest);
 const pcm=score?scorePCM(score):original.pcm;
 const descriptor={...c.descriptor,profile:PROFILE,traceKind:score?'resident-trait-score':c.descriptor.traceKind,pcmSha256:sha(pcm),...(score?{score,scoreVersion:'integer-triangle/1'}:{})};
 const bytes=Buffer.from(JSON.stringify(descriptor));
 const body=Buffer.concat([Buffer.from('WAVE'),chunk('fmt ',Buffer.from('0100020080bb000000ee020004001000','hex')),chunk('s0id',bytes),chunk('s0ar',svg),chunk('data',pcm)]);
 const header=Buffer.alloc(8);header.write('RIFF');header.writeUInt32LE(body.length,4);const wav=Buffer.concat([header,body]);
 const compressed=gzipSync(wav,{level:9});
 const manifest={...c.manifest,profile:PROFILE,descriptorSha256:sha(bytes),wavSha256:sha(wav),transport:{encoding:'gzip',sha256:sha(compressed),bytes:compressed.length,decodedBytes:wav.length}};
 return {wav,compressed,manifest,descriptor,record:c.record};
}
export function decode(wav,manifest){return readCarrier(wav,manifest,PROFILE);}
export function unpack(compressed,manifest){
 const t=manifest?.transport;
 if(!t||t.encoding!=='gzip'||!Number.isSafeInteger(t.bytes)||t.bytes<=0||t.bytes>9*1024*1024||!Number.isSafeInteger(t.decodedBytes)||t.decodedBytes<44||t.decodedBytes>9*1024*1024||compressed.length!==t.bytes||sha(compressed)!==t.sha256)throw Error('Invalid transport');
 const wav=gunzipSync(compressed,{maxOutputLength:t.decodedBytes});
 if(wav.length!==t.decodedBytes)throw Error('Invalid decoded size');decode(wav,manifest);return wav;
}
