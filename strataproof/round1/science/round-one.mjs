// S1 is a small published benchmark profile using familiar RLE, temporal copy and LZ primitives.
// The media decoder below is standalone: it has no corpus lookup, external files or network dependency.
const W = 32, H = 24, F = 12, FPS = 8, N = W * H;
const MAX_CLIP_BYTES = 32768;
const bounds = (ok, why) => { if (!ok) throw new Error(why); };
const byteHex = n => n.toString(16).padStart(2,'0');
export const toHex = bytes => Array.from(bytes,byteHex).join('');
function fromHex(value) {
  bounds(typeof value==='string' && value.length>0 && value.length<=MAX_CLIP_BYTES*2 &&
    !(value.length%2) && /^[0-9a-f]+$/.test(value),'Invalid or oversized lowercase hex asset');
  return Uint8Array.from(value.match(/../g),pair=>parseInt(pair,16));
}
const sha = async bytes => toHex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
const clipSource = [
  {id:'tide-register',title:'Tide Register',description:'A whitecap travels across the water below a stepped coastal trench, a red survey flag and a pale sun.',
    colors:['24253b','54537a','9196bc','d1d3d9','f3e4bb','394850','79a5a1','e5785b'],rgbaSha256:'0a56aa171ed9cfe41af305de36a42d4dacd133d003293155fb946407923c5e38'},
  {id:'press-relay',title:'Press Relay',description:'A vermilion registration carriage passes between the two tracks of a small field press.',
    colors:['171b20','343e42','526667','97aaa0','e2d9bb','f2825e','f5ae65','66998a'],rgbaSha256:'623b55e775069364f00c7ec79e1cd1a9b3ae935de4bdad529d3c999c93b7e2ae'},
  {id:'fault-bloom',title:'Fault Bloom',description:'Mineral bands fold around a split in the ground while small bright grains trace its edge.',
    colors:['211e35','3c3350','624d69','977487','c79383','f1c493','f3e6c1','84b5a6'],rgbaSha256:'3af233ff11f99ea6eaaf9b11a445e8082af0d73c3fff2fd93c7dd7073ee28c64'}
];
export const roundOneSpec = {
  id:'strata/round-1/chain-native-motion/1',profile:'S1 indexed motion v1',
  width:W,height:H,frameCount:F,fps:FPS,maxClipBytes:MAX_CLIP_BYTES,clips:clipSource,
  corpusSha256:'bbfcb715e384136cb87c061a64b9c2dd97e378aeeac059188616361321264fdf',
  pixelEncoding:'RGBA8888, alpha 255, frame-major then row-major; SHA-256 over raw RGBA bytes per clip',
  entryEncoding:'SHA-256 over big-endian uint32 byte length + asset bytes for each clip in canonical order',
  scoring:'Minimize total standalone S1 asset bytes, including each header and RGB palette; decoder deployment, gas and transport are separate costs.',
  provenance:'Three original procedural pixel-art loops authored for the StrataProof Round 1 corpus. These benchmark works are unminted. No previous NFT, external archive or image model supplies their pixels.'
};
const step = [0,1,2,2,3,3,3,2,2,1,0,0];
const coast = [11,11,12,12,12,13,13,13,12,12,11,11,10,10,10,9,9,9,10,10,9,9,8,8,8,8,7,7,7,6,6,6];
function tide(x,y,t) {
  const shore=coast[x], sea=16+((x>>3)&1);
  let c = y<7?2:3;
  if ((x-6)**2 + (y-5)**2<=8) c=4;
  if (x>16 && y===4 && ((x+t)%18<5)) c=4;
  if (y>=shore) {
    const depth=y-shore;
    c = depth===0 ? 4 : depth<=2 ? 1 : depth===3 ? 2 : 0;
    if (depth>4 && ((x+2*y)%13<3)) c=1;
    if (x>=16 && x<25 && y>=shore && y<=shore+1 && (x<18 || x>=21)) c=5;
  }
  if (x===25 && y>=2 && y<=7) c=0;
  if (x>25 && x<30 && y===2+(x===29 && step[t]>=2?1:0)) c=7;
  if (x===26 && y===3) c=7;
  if (y>=sea) {
    const phase=(x+2*t+(y>>1))%12;
    c= y<sea+2 ? 6 : y<21 ? 5 : 1;
    if ((y+3)%4===0 && phase<5) c=6;
    if ((y===sea || y===20) && phase<3) c=4;
    if (y===23 && (x-t+36)%12<5) c=0;
  }
  return c;
}
const ellipsePath = [[5,0],[4,1],[3,2],[0,2],[-3,2],[-4,1],[-5,0],[-4,-1],[-3,-2],[0,-2],[3,-2],[4,-1]];
function press(x,y,t) {
  let c=(x%8===0 && y%6===0)?2:0;
  if (x>=2 && x<=29 && y>=3 && y<=20) c=1;
  if (x>=4 && x<=27 && y>=5 && y<=18) c=(y===5 || y===18)?3:0;
  if (y>=8 && y<=15 && x>=5 && x<=26) {
    c=(y===8 || y===15)?2:1;
    if (y===10 || y===13) c=((x+t)%4<2)?3:2;
  }
  for (const [cx,cy] of [[3,4],[28,4],[3,19],[28,19]]) if (x===cx && y===cy) c=4;
  const column=4+2*t;
  if (x>=column && x<=column+3 && y>=7 && y<=16) {
    c=(x===column || y===7 || y===16)?5:6;
    if (y===11 || y===12) c=0;
  }
  if (y===22 && x>=3 && x<=28) c=x<4+2*t?7:2;
  if ((y===0 || y===1) && x>18 && x<30 && (x+t)%4===0) c=3;
  return c;
}
function fault(x,y,t) {
  const split=14+((y*3+2)>>3)%4;
  const slide=x>=split ? step[t]-1 : 0;
  const dx=x-15, dy=2*(y+slide-14);
  const d = Math.max(Math.abs(dx),Math.abs(dy)) + (Math.min(Math.abs(dx),Math.abs(dy))>>1);
  const band=((d+(dx>0?2:0))>>1)%10;
  let c=[1,2,3,4,5,4,3,2,0,1][band];
  if (x===split) c=0;
  if (x===split+1 && (y+t)%6<3) c=7;
  const [a,b]=ellipsePath[t];
  if ((x===8+a && y===14+b) || (x===23-a && y===9-b)) c=6;
  if ((x===2 || x===29) && (y===2 || y===21)) c=6;
  return c;
}
const draw = {'tide-register':tide,'press-relay':press,'fault-bloom':fault};
function clipById(id) {
  const clip=clipSource.find(clip=>clip.id===id);
  bounds(clip,'Unknown corpus clip'); return clip;
}
function colorBytes(clip) {
  return Uint8Array.from(clip.colors.flatMap(color=>color.match(/../g).map(c=>parseInt(c,16))));
}
export function fixtureFrames(id) {
  clipById(id);
  const pixels=new Uint8Array(N*F), fn=draw[id];
  for(let t=0;t<F;t++) for(let y=0;y<H;y++) for(let x=0;x<W;x++) pixels[t*N+y*W+x]=fn(x,y,t);
  return pixels;
}
export function rgbaFrames(indices,paletteRGB) {
  const result=new Uint8Array(indices.length*4);
  for(let i=0;i<indices.length;i++) {
    const j=3*indices[i], off=i*4;
    result[off]=paletteRGB[j]; result[off+1]=paletteRGB[j+1]; result[off+2]=paletteRGB[j+2]; result[off+3]=255;
  }
  return result;
}
export function decodeClip(bytes) {
  bounds(bytes instanceof Uint8Array && bytes.length>=12 && bytes.length<=MAX_CLIP_BYTES,'Asset outside profile byte limits');
  const [m0,m1,version,width,height,frameCount,fps,entries]=bytes;
  bounds(m0===83 && m1===80 && version===1,'Unknown S1 header');
  bounds(width>=1 && width<=64 && height>=1 && height<=64 && frameCount>=1 && frameCount<=32 && fps>=1 && fps<=60 &&
    entries>=1 && entries<=16 && width*height*frameCount<=32768,'Invalid S1 dimensions, timing or palette');
  const paletteEnd=8+entries*3, frameSize=width*height, indices=new Uint8Array(frameSize*frameCount);
  bounds(bytes.length>paletteEnd,'Truncated palette or command stream');
  let p=paletteEnd, out=0;
  while(out<indices.length) {
    bounds(p<bytes.length,'Incomplete frame');
    const instruction=bytes[p++],op=instruction>>6,k=(instruction&63)+1;
    bounds(k<=frameSize-out%frameSize,'Command crosses frame boundary');
    if(op===0) {
      bounds(p+k<=bytes.length,'Truncated literals');
      for(let j=0;j<k;j++) {const index=bytes[p++]; bounds(index<entries,'Unknown literal color'); indices[out++]=index;}
    } else if(op===1) {
      bounds(p<bytes.length && bytes[p]<entries,'Invalid repeat color');
      indices.fill(bytes[p++],out,out+k); out+=k;
    } else {
      let distance=frameSize;
      if(op===3) {bounds(p+2<=bytes.length,'Truncated distance'); distance=(bytes[p++]<<8)|bytes[p++];}
      bounds(distance>0 && distance<=out,'Unavailable source pixels');
      for(let j=0;j<k;j++,out++) indices[out]=indices[out-distance];
    }
  }
  bounds(p===bytes.length,'Trailing bytes after final frame');
  return {width,height,frameCount,fps,paletteRGB:bytes.slice(8,paletteEnd),indices};
}

function sameSpan(pixels,p,to,end) {
  let n=0;
  while(n<64 && p+n<end && pixels[p+n]===pixels[to+n]) n++;
  return n;
}
function repeatSpan(pixels,p,end) {
  let n=1;
  while(n<64 && p+n<end && pixels[p+n]===pixels[p]) n++;
  return n;
}
function temporalSpan(pixels,p,end) {
  return p<N ? 0 : sameSpan(pixels,p,p-N,end);
}
function tokenBytes(bytes,pixels,p,op,len,dist) {
  bytes.push((op<<6)|(len-1));
  if(op===0) for(let j=0;j<len;j++) bytes.push(pixels[p+j]);
  if(op===1) bytes.push(pixels[p]);
  if(op===3) bytes.push(dist>>8,dist&255);
}
function encodeGreedy(pixels,bytes,literal) {
  for(let p=0;p<pixels.length;) {
    const end=p-p%N+N;
    const temporal=literal ? 0 : temporalSpan(pixels,p,end);
    const repeat=literal ? 0 : repeatSpan(pixels,p,end);
    let len,op;
    if(temporal>=2 && temporal>=repeat) {op=2;len=temporal;}
    else if(repeat>=3) {op=1;len=repeat;}
    else {
      op=0;len=1;
      while(len<64 && p+len<end && (literal ||
        (temporalSpan(pixels,p+len,end)<2 && repeatSpan(pixels,p+len,end)<3))) len++;
    }
    tokenBytes(bytes,pixels,p,op,len,0);p+=len;
  }
}
// Shortest-path parsing over a bounded dictionary shortlist. This encoder makes no optimality claim.
function encodeSearch(pixels,bytes,effort) {
  const active=new Map();
  const predecessor = new Int32Array(pixels.length).fill(-1);
  for(let i=0;i+2<pixels.length;i++) {
    const key=(pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2];
    predecessor[i]=active.get(key)??-1;
    active.set(key,i);
  }
  const length=new Uint8Array(pixels.length), tokenType=new Uint8Array(pixels.length), distance=new Uint16Array(pixels.length);
  const cost=new Uint32Array(pixels.length+1);
  for(let p=pixels.length-1;p>=0;p--) {
    const end=p-p%N+N, cap=Math.min(64,end-p);
    let best=Infinity;
    function consider(op,k,dist,price) {
      const total=price+cost[p+k];
      if(total<best) {best=total;tokenType[p]=op;length[p]=k;distance[p]=dist;}
    }
    for(let k=cap;k>=1;k--) consider(0,k,0,1+k);
    for(let k=repeatSpan(pixels,p,end);k>=1;k--) consider(1,k,0,2);
    for(let k=temporalSpan(pixels,p,end);k>=1;k--) consider(2,k,0,1);
    let longest=2;
    for(let q=predecessor[p],i=0;q>=0 && i<effort && longest<cap;q=predecessor[q],i++) {
      const match=sameSpan(pixels,p,q,end);
      for(let k=longest+1;k<=match;k++) consider(3,k,p-q,3);
      longest=Math.max(longest,match);
    }
    cost[p]=best;
  }
  for(let p=0;p<pixels.length;p+=length[p]) tokenBytes(bytes,pixels,p,tokenType[p],length[p],distance[p]);
}
export function encodeClip(id,strategy='starter') {
  const clip=clipById(id),pal=colorBytes(clip),pixels=fixtureFrames(id);
  const bytes=[83,80,1,W,H,F,FPS,pal.length/3,...pal];
  if(strategy==='literal'||strategy==='starter') encodeGreedy(pixels,bytes,strategy==='literal');
  else if(strategy==='search') encodeSearch(pixels,bytes,12);
  else throw Error('Unknown encoder strategy');
  return Uint8Array.from(bytes);
}
export function makeEntry(strategy='starter') {
  return {clips:clipSource.map(c=>({id:c.id,hex:toHex(encodeClip(c.id,strategy))}))};
}
function exactKeys(obj,keys) {
  return obj!==null && typeof obj==='object' && !Array.isArray(obj) &&
    Object.keys(obj).length===keys.length && keys.every(key=>Object.hasOwn(obj,key));
}
export async function verifyEntry(entry) {
  bounds(exactKeys(entry,['clips']) && Array.isArray(entry.clips) && entry.clips.length===clipSource.length,'Expected one asset per corpus clip');
  const clips=[],packed=[];
  for(const [index,candidate] of entry.clips.entries()) {
    const spec=clipSource[index];
    bounds(exactKeys(candidate,['id','hex']) && candidate.id===spec.id,'Unknown or out-of-order clip');
    const bytes=fromHex(candidate.hex),decoded=decodeClip(bytes);
    bounds(decoded.width===W && decoded.height===H && decoded.frameCount===F && decoded.fps===FPS,'Dimensions or playback timing changed');
    const rgbaSha256=await sha(rgbaFrames(decoded.indices,decoded.paletteRGB));
    bounds(rgbaSha256===spec.rgbaSha256,'Frame pixels differ for '+spec.id);
    clips.push({id:spec.id,bytes:bytes.length,rgbaSha256});
    packed.push(Uint8Array.of(bytes.length>>>24,bytes.length>>>16,bytes.length>>>8,bytes.length),bytes);
  }
  const totalBytes=clips.reduce((sum,clip)=>sum+clip.bytes,0);
  const body=new Uint8Array(totalBytes+4*clips.length);
  let off=0;
  for(const part of packed){body.set(part,off);off+=part.length;}
  return {totalBytes,clips,corpusSha256:roundOneSpec.corpusSha256,entrySha256:await sha(body)};
}
