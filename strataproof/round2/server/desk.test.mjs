import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createPhotoDesk} from './desk.mjs';
import {decodeStill} from '../codec/reader.mjs';
const file=name=>readFile(new URL('../'+name,import.meta.url));
const results=JSON.parse(await file('codec/results.json'));
const anchor=results.clips[0];
const assets=[{id:anchor.id,width:anchor.width,height:anchor.height,pixelSha256:anchor.pixelSha256,referenceBytes:anchor.bestPacketBytes}];
const work={rulesSha256:'test',assets};
const url='https://unit.test/api/proof/round-2';
class Bucket {
  constructor(){this.objects=new Map();this.next=0;}
  async put(key,body,{onlyIf}) {
    const old=this.objects.get(key);
    if ((onlyIf.etagDoesNotMatch==='*' && old) || (onlyIf.etagMatches && old?.etag!==onlyIf.etagMatches)) return null;
    const object={etag:String(++this.next),json:async()=>JSON.parse(body)};
    this.objects.set(key,object);return object;
  }
  async get(key){return this.objects.get(key);}
}
const post=(path,packet,extra={})=>new Request(url+path+'?asset='+anchor.id,{method:'POST',headers:{'content-type':'application/octet-stream',...extra},body:packet});
test('public work and private replay keep immutable photo identity',async()=>{
  const desk=createPhotoDesk({work,decodeStill});
  assert.deepEqual(await (await desk(new Request(url+'/work'),{})).json(),work);
  const env={BUCKET:new Bucket()};
  const packet=await file('codec/'+anchor.bestPacket);
  const check=await desk(post('/check',packet),env);
  const data=await check.json();
  assert.equal(check.status,200);assert.equal(data.packetSha256,anchor.bestPacketSha256);
  assert.equal(data.improvementBytes,0);assert.equal(data.verified,true);
  assert.equal((await (await desk(new Request(url+'/records'),env)).json()).entries.length,0);
  const raw=await file('codec/'+anchor.baselinePacket);
  raw[16]^=16;assert.equal((await desk(post('/check',raw),env)).status,422);
  raw.writeUInt16BE(65535,4);assert.equal((await desk(post('/check',raw),env)).status,422);
  assert.equal((await desk(post('/check',Buffer.alloc(262145)),env)).status,413);
  assert.equal((await desk(post('/check',packet,{origin:'https://other.test'}),env)).status,403);
});
test('records accept strictly smaller verified bytes and retain the exact replay packet',async()=>{
  const desk=createPhotoDesk({work,decodeStill});
  const env={BUCKET:new Bucket()};
  const packet=await file('challenger/packets/'+anchor.id+'.ssp');
  const headers={'x-strata-publish':'yes','x-strata-contributor':'Studio test'};
  assert.equal((await desk(post('/submit',packet),env)).status,400);
  const answer=await desk(post('/submit',packet,headers),env);
  const row=await answer.json();
  assert.equal(answer.status,201);assert.equal(row.accepted,true);
  const saved=await desk(new Request('https://unit.test'+row.entry.packetUrl),env);
  assert.deepEqual(Buffer.from(await saved.arrayBuffer()),packet);
  const repeat=await desk(post('/submit',packet,headers),env);
  assert.equal((await repeat.json()).duplicate,true);
  const release=await desk(post('/submit',await file('codec/'+anchor.bestPacket),headers),env);
  assert.equal((await release.json()).accepted,false);
  const list=await (await desk(new Request(url+'/records'),env)).json();
  assert.equal(list.entries[0].packetSha256,row.packetSha256);
  assert.equal(list.entries[0].contributor,'Studio test');
});
