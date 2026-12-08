import test from 'node:test';
import assert from 'node:assert/strict';
import {carrierFor,CATALOGUE_REVISION} from './catalogue.mjs';
import {decode,metadata,tracePCM} from './carrier.mjs';
export function binding(kind,designId,pairedDesignId=designId){return {chainId:'31337',collection:'0x'+'1'.repeat(40),tokenId:String(designId+9000),kind,designId,pairedCollection:'0x'+'2'.repeat(40),pairedTokenId:String(pairedDesignId+12000),pairedDesignId,catalogueRevision:CATALOGUE_REVISION,artworkVersion:kind==='trench'?'trench-3':'gen0-v2',state:'0'};}
test('each side recovers its exact SVG and exposes bound metadata',()=>{
 for(const kind of ['trench','resident']){
  const c=carrierFor(binding(kind,3,3003));assert.equal(decode(c.wav,c.manifest).svg,Buffer.from(c.record.image.split(',')[1],'base64').toString());
  const m=metadata(c.record,c.manifest,'https://example.invalid/carrier.wav');assert.equal(m.properties.strata0xCarrier.identity.tokenId,'9003');
  for(const field of ['tokenId','pairedTokenId','chainId','state'])assert.throws(()=>decode(c.wav,{...c.manifest,identity:{...c.manifest.identity,[field]:'99'}}));
  for(const field of ['designId','pairedDesignId'])assert.throws(()=>decode(c.wav,{...c.manifest,identity:{...c.manifest.identity,[field]:4}}));
  for(const offset of [0,4,20,50,Math.floor(c.wav.length/2),c.wav.length-1]){const b=Buffer.from(c.wav);b[offset]^=1;assert.throws(()=>decode(b,c.manifest));}
  assert.throws(()=>decode(c.wav.subarray(0,-1),c.manifest));assert.throws(()=>decode(Buffer.concat([c.wav,Buffer.from([0])]),c.manifest));assert.throws(()=>decode(c.wav));
  assert.equal(carrierFor(binding(kind,3,3003)).manifest.wavSha256,c.manifest.wavSha256);
  assert.throws(()=>metadata(carrierFor(binding(kind,4)).record,c.manifest,'https://example.invalid/4.wav'));
 }
});
test('unsupported catalogue, evolution and malformed routes fail closed',()=>{
 assert.throws(()=>carrierFor({...binding('trench',1),catalogueRevision:'0'.repeat(40)}));
 assert.throws(()=>carrierFor({...binding('resident',1),state:'1'}));
 for(const points of [[],new Array(2),[[0,0],[NaN,1]],[[0,0],[0,0]]])assert.throws(()=>tracePCM(points));
});
test('open trench traces stay on the authored route instead of connecting endpoints',()=>{
 for(const id of [1,3,1000,2000,3003,4000]){
  const c=carrierFor(binding('trench',id)),route=c.record.properties.centerline;
  const min=[Math.min(...route.map(p=>p[0])),Math.min(...route.map(p=>p[1]))];
  const max=[Math.max(...route.map(p=>p[0])),Math.max(...route.map(p=>p[1]))];
  const span=Math.max(max[0]-min[0],max[1]-min[1]);
  const points=route.map(p=>p.map((v,a)=>(v-(min[a]+max[a])/2)/span*48000*(a?-1:1)));
  const pcm=decode(c.wav,c.manifest).pcm;
  for(let i=0;i<512;i++){
   const x=pcm.readInt16LE(4*i),y=pcm.readInt16LE(4*i+2);let nearest=Infinity;
   for(let j=1;j<points.length;j++){
    const [ax,ay]=points[j-1],[bx,by]=points[j],dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;
    const t=l?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/l)):0;
    nearest=Math.min(nearest,Math.hypot(x-ax-t*dx,y-ay-t*dy));
   }
   assert(nearest<=1,'PCM trace left the centreline for '+id);
  }
 }
});
