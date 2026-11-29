// RGBA8, non-interlaced sRGB channel values, no timestamps or platform metadata.
// Filter Sub is fixed across scanlines. zlib is pinned to the vendored encoder.
import {zlibSync} from './vendor/zlib.mjs';

const crcTable = Uint32Array.from({length:256},(_,i)=>{
  for(let j=0;j<8;j++) i=i&1 ? 0xedb88320^(i>>>1) : i>>>1;
  return i>>>0;
});
function chunk(name, data) {
  const bytes = new Uint8Array(data.length+12), view=new DataView(bytes.buffer);
  view.setUint32(0,data.length);
  for(let i=0;i<4;i++) bytes[4+i]=name.charCodeAt(i);
  bytes.set(data,8);
  let crc=0xffffffff;
  for(let i=4;i<bytes.length-4;i++) crc=crcTable[(crc^bytes[i])&255]^(crc>>>8);
  view.setUint32(bytes.length-4,(~crc)>>>0);
  return bytes;
}
export function checkImage({width,height,data}) {
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||
    width*height>16777216||!(data instanceof Uint8Array||data instanceof Uint8ClampedArray)||data.length!==4*width*height)
    throw new RangeError('Expected packed 8-bit RGBA pixels.');
}
export function encodePng(image) {
  checkImage(image);
  const {width,height,data}=image, stride=width*4;
  const header=new Uint8Array(13), view=new DataView(header.buffer);
  view.setUint32(0,width); view.setUint32(4,height); header[8]=8; header[9]=6;
  const filtered=new Uint8Array((stride+1)*height);
  for(let y=0;y<height;y++) {
    const src=y*stride, out=y*(stride+1);
    filtered[out]=1;
    for(let x=0;x<stride;x++) filtered[out+1+x]=data[src+x]-(x<4?0:data[src+x-4]);
  }
  const pieces=[Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',header),
    chunk('IDAT',zlibSync(filtered,{level:6})),chunk('IEND',new Uint8Array())];
  const bytes=new Uint8Array(pieces.reduce((n,p)=>n+p.length,0));
  let at=0;
  for(const p of pieces){bytes.set(p,at);at+=p.length;}
  return bytes;
}
