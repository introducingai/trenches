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

import {stageStudioRecords} from './stage.mjs';
import {createHash} from 'node:crypto';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const report=JSON.parse(await file('challenger/result.json'));
const allAssets=results.clips.map(c=>({id:c.id,width:c.width,height:c.height,pixelSha256:c.pixelSha256,referenceBytes:c.bestPacketBytes}));
const readStudio=id=>file('challenger/packets/'+id+'.ssp');
test('published studio results replay without R2 and establish the opening score with an empty store',async()=>{
  const frozen=await stageStudioRecords(allAssets,report,readStudio);
  const desk=createPhotoDesk({work:{...work,assets:allAssets},decodeStill,studioRecords:frozen});
  for(const env of [{},{BUCKET:new Bucket()}]) {
    const rows=await (await desk(new Request(url+'/records'),env)).json();
    assert.equal(rows.entries.length,3); assert.equal(rows.liveStorage,Boolean(env.BUCKET));
    for(const row of rows.entries) {
      assert.equal(row.provenance,'published-research');assert.equal(row.contributor,'Strata Research');
      assert.equal(Object.hasOwn(row,'submittedAt'),false);
      const r=await desk(new Request(new URL(row.packetUrl,url)),env);assert.equal(r.status,200);
      assert.deepEqual(Buffer.from(await r.arrayBuffer()),await readStudio(row.asset));
    }
  }
  const env={BUCKET:new Bucket()},headers={'x-strata-publish':'yes','x-strata-contributor':'Replay'};
  const copy=await desk(post('/submit',await readStudio(anchor.id),headers),env);
  const duplicate=await copy.json();
  assert.equal(duplicate.duplicate,true);assert.equal(duplicate.entry.contributor,'Strata Research');
  const slower=await desk(post('/submit',await file('codec/'+anchor.bestPacket),headers),env);
  assert.equal((await slower.json()).accepted,false);
  assert.equal(env.BUCKET.objects.has('strataproof/still-records/test/'+anchor.id),false);
});
test('a stronger external record displaces a studio record while its exact published packet stays accessible',async()=>{
  // Use an independently valid earlier release and the frozen challenger as its improvement.
  const original=await file('codec/'+anchor.bestPacket),rawAnchor={...assets[0],referenceBytes:anchor.baselinePacketBytes};
  const seedReport={schema:report.schema,referenceBytes:rawAnchor.referenceBytes,packetBytes:original.length,
    clips:[{id:anchor.id,referenceBytes:rawAnchor.referenceBytes,packetBytes:original.length,packetSha256:sha(original),pixelSha256:anchor.pixelSha256}]};
  const frozen=await stageStudioRecords([rawAnchor],seedReport,async()=>original);
  const desk=createPhotoDesk({work:{...work,assets:[rawAnchor]},decodeStill,studioRecords:frozen});
  const bucket=new Bucket(),env={BUCKET:bucket}, headers={'x-strata-publish':'yes','x-strata-contributor':'Outside test'};
  const external=await readStudio(anchor.id);
  const [first,second]=await Promise.all([desk(post('/submit',external,headers),env),desk(post('/submit',external,headers),env)]);
  assert.deepEqual([first.status,second.status].sort(),[200,201]);
  const rows=await (await desk(new Request(url+'/records'),env)).json();
  assert.equal(rows.entries[0].packetSha256,sha(external));assert.equal(rows.entries[0].provenance,'public-submission');
  const released=await desk(new Request('https://unit.test'+frozen[anchor.id].receipt.packetUrl),env);
  assert.deepEqual(Buffer.from(await released.arrayBuffer()),original);
});
test('build staging refuses changed packet hashes, wrong pixels or dimensions and misreported totals',async()=>{
  const readWrong=async id=>{const b=Buffer.from(await readStudio(id));b[16]^=1;return b;};
  await assert.rejects(stageStudioRecords(allAssets,report,readWrong),/digest/);
  const changed=allAssets.map((a,i)=>i===0?{...a,width:a.width+1}:a);
  await assert.rejects(stageStudioRecords(changed,report,readStudio),/pixels/);
  const forged=structuredClone(report); forged.clips[0].pixelSha256='ff'.repeat(32);
  const wrong=allAssets.map((a,i)=>i===0?{...a,pixelSha256:forged.clips[0].pixelSha256}:a);
  await assert.rejects(stageStudioRecords(wrong,forged,readStudio),/pixels/);
  await assert.rejects(stageStudioRecords(allAssets,{...report,packetBytes:1},readStudio),/totals/);
});
