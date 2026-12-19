import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createMediaExchange,measureMediaDispatches} from './exchange.mjs';

class TestBucket {
  items = new Map();
  sequence = 0;
  dropArchive = false;
  async get(key) {
    const item=this.items.get(key);
    return item && {etag:item.etag,json:async()=>JSON.parse(item.value)};
  }
  async put(key,value,{onlyIf}) {
    if (this.dropArchive && key.includes('/entry/')) throw Error('Simulated interruption');
    const current=this.items.get(key);
    if (current && onlyIf.etagDoesNotMatch==='*') return null;
    if (onlyIf.etagMatches && onlyIf.etagMatches!==current?.etag) return null;
    const item={etag:String(++this.sequence),value}; this.items.set(key,item); return {etag:item.etag};
  }
}
const hash=x=>createHash('sha256').update(x).digest('hex');
const corpusId=hash('corpus');
function receipt(x) {
  return {totalBytes:x.length,corpusSha256:corpusId,entrySha256:hash(x),clips:[{id:'clip',bytes:x.length,rgbaSha256:hash('pixels')}]};
}
function api() {
  const bucket=new TestBucket();
  let now=1785330000000, verifies=0;
  const baseline=receipt('l'.repeat(140)),starter=receipt('s'.repeat(100)),reference=receipt('r'.repeat(50));
  const metric=x=>({totalBytes:x.length,dispatches:x.startsWith('good:')?(Number(x[5]) || 5):50,clips:[]});
  const anchorCosts={baseline:{totalBytes:140,dispatches:2},starter:{totalBytes:100,dispatches:10},reference:{totalBytes:50,dispatches:20}};
  const handler=createMediaExchange({work:{id:'test'},baseline,starter,reference,anchorCosts,clock:()=>now,measureDispatches:({clips})=>metric(clips[0].hex),
    verifyEntry:async({clips})=>{
      verifies++;
      if (clips?.[0]?.id!=='clip' || !/^good:/.test(clips[0].hex) && !/^[lsr]+$/.test(clips[0].hex)) throw Error('Frame pixels differ');
      return receipt(clips[0].hex);
    }
  });
  const url='https://proof.example/api/proof/round-1/';
  const get=async path=>handler(new Request(url+path),{BUCKET:bucket});
  const post=async(route,body,headers={})=>handler(new Request(url+route,{
    method:'POST',headers:{'content-type':'application/json',...headers},body:typeof body==='string'?body:JSON.stringify(body)
  }),{BUCKET:bucket});
  const packet=x=>({clips:[{id:'clip',hex:x}]});
  const issue=(x,name='First Solver',track='submit')=>post(track,{candidate:packet(x),contributor:name,publish:true});
  return {bucket,handler,post,get,packet,issue,count:()=>verifies,advance:()=>now+=600001};
}
test('publishes the fixture and references, verifies privately without recording a submission',async()=>{
  const a=api(); const work=await (await a.get('work')).json();
  assert.equal(work.starter.totalBytes,100); assert.ok(work.protocol.fixture.endsWith('work-fixtures.json'));
  const check=await (await a.post('check',{candidate:a.packet('good:solo')})).json();
  assert.equal(check.verified,true); assert.equal(check.eligibleAgainstStarter,true); assert.equal(check.private,true);
  assert.deepEqual((await (await a.get('leaderboard')).json()).entries,[]);
  assert.equal((await a.get('entries/'+check.receipt.entrySha256)).status,404);
});
test('independent verification precedes public ranking and reserved packets cannot acquire a contributor',async()=>{
  const a=api();
  assert.equal((await a.issue('altered pixels')).status,422);
  const official=await (await a.issue('r'.repeat(50))).json();
  assert.equal(official.accepted,false);
  assert.match(official.reason,/published reference/);
  assert.equal((await a.issue('good:x','\u202eevil')).status,400);
  assert.equal((await a.post('submit',{candidate:a.packet('good:z'),contributor:'OK',publish:false})).status,400);
  assert.deepEqual((await (await a.get('leaderboard')).json()).entries,[]);
});
test('archives a strict record, accepts a second size above that record, and preserves first credit',async()=>{
  const a=api(); const first='good:123456',next='good:'+'bc'.repeat(25);
  assert.equal((await a.issue('good:'+'k'.repeat(95))).status,200);
  const published=await (await a.issue(first)).json();
  assert.equal(published.accepted,true); assert.equal(published.entry.kind,'record');
  const later=await (await a.issue(next,'Second Solver')).json();
  assert.equal(later.accepted,true); assert.equal(later.entry.kind,'verified-improvement');
  const dup=await (await a.issue(first,'Someone else')).json();
  assert.equal(dup.duplicate,true); assert.equal(dup.entry.contributor,'First Solver');
  const tied=await (await a.issue('good:654321','Different content')).json();
  assert.equal(tied.accepted,false); assert.match(tied.reason,/exact byte score/);
  const board=await (await a.get('leaderboard')).json();
  assert.deepEqual(board.entries.map(x=>x.receipt.totalBytes),[11,55]); assert.equal(board.bestBytes,11);
  const archive=await (await a.get('entries/'+dup.entry.id)).json();
  assert.deepEqual(archive.entry.candidate,a.packet(first)); assert.deepEqual(archive.entry.receipt,receipt(first));
});
test('concurrent contenders merge using CAS and identical entries acquire only one credit',async()=>{
  const a=api(); const results=await Promise.all([
    a.issue('good:one','A'),a.issue('good:one','B'),a.issue('good:three','C')]);
  assert.deepEqual(results.map(x=>x.status).sort(),[200,201,201]);
  const {entries}=await (await a.get('leaderboard')).json();
  assert.deepEqual(entries.map(x=>x.receipt.totalBytes),[8,10]);
  assert.equal((await (await a.get('entries/'+entries[0].id)).json()).entry.contributor,entries[0].contributor);
});
test('retry recovers an archive interruption after the ranked state was committed',async()=>{
  const a=api(); a.bucket.dropArchive=true;
  const candidate='good:retry';
  assert.equal((await a.issue(candidate)).status,503);
  assert.deepEqual((await (await a.get('entries/'+hash(candidate))).json()).entry.candidate,a.packet(candidate));
  a.bucket.dropArchive=false;
  const retry=await (await a.issue(candidate,'Another label')).json();
  assert.equal(retry.duplicate,true); assert.equal(retry.entry.contributor,'First Solver');
  assert.ok([...a.bucket.items.keys()].some(x=>x.endsWith('/entry/'+hash(candidate))));
});
test('eviction keeps old entries addressable and a retry cannot reclaim their size or label',async()=>{
  const a=api();
  for (let size=95;size>=70;size--) await a.issue('good:'+'k'.repeat(size-5),'Archive');
  const board=await (await a.get('leaderboard')).json();
  assert.equal(board.entries.length,24); assert.equal(board.entries[0].receipt.totalBytes,70);
  const oldest='good:'+'k'.repeat(90);
  assert.equal((await (await a.get('entries/'+hash(oldest))).json()).entry.contributor,'Archive');
  assert.equal((await (await a.issue(oldest,'Copy')).json()).duplicate,true);
  assert.match((await (await a.issue('good:'+'w'.repeat(90))).json()).reason,/outside/);
});
test('bounded stream, origin, verbs and both per-client and global quotas apply to unsuccessful work',async()=>{
  const a=api(); const ip={'cf-connecting-ip':'192.0.2.13'};
  assert.equal((await a.post('check','x'.repeat(205000))).status,413);
  assert.equal((await a.post('check','{}',{origin:'https://else.example'})).status,403);
  assert.equal((await a.post('check','{}',{'content-type':'text/plain'})).status,415);
  assert.equal((await a.get('submit')).status,405);
  for (let i=0;i<8;i++) assert.equal((await a.post('check',{candidate:a.packet('x')},ip)).status,422);
  let blocked=await a.post('check',{candidate:a.packet('good:valid')},ip);
  assert.equal(blocked.status,429); assert.ok(+blocked.headers.get('retry-after')>0);
  assert.equal(a.count(),8);
  let count=0; while (count++<60 && (await a.post('check','{}')).status!==429) {}
  assert.ok(count<60);
  assert.ok([...a.bucket.items.values()].every(item=>!item.value.includes('192.0.2.13')));
  a.advance(); assert.equal((await a.post('check',{candidate:a.packet('good:valid')},ip)).status,200);
});
test('scores every instruction, skipping only its data operands; malformed framing is rejected',()=>{
  // Four pixels per frame. Frame one uses literal and run; frame two uses previous
  // frame and backreference. Repeated data bytes are never mistaken for commands.
  const header=[83,80,1,4,1,2,8,2,0,0,0,255,255,255];
  const stream=[1,0,1,65,0,129,193,0,1];
  const bytes=[...header,...stream]; const hex=Buffer.from(bytes).toString('hex');
  const candidate={clips:[0,1,2].map(i=>({id:String(i),hex}))}; const cost=measureMediaDispatches(candidate);
  assert.equal(cost.dispatches,12); assert.equal(cost.totalBytes,bytes.length*3);
  assert.deepEqual(cost.clips.map(c=>c.dispatches),[4,4,4]);
  candidate.clips[0].hex+='00';
  assert.throws(()=>measureMediaDispatches(candidate),/length|stream/);
});
test('Pareto board archives real tradeoffs, removes dominated public rows and keeps earlier packets readable',async()=>{
  const a=api();
  const h=await (await a.get('pareto')).json();
  assert.equal(h.status,'open');assert.equal(h.anchors.length,3);assert.ok(h.anchors.every(x=>x.efficient));
  const slow='good:9'+'a'.repeat(60),fast='good:2'+'b'.repeat(64),better='good:8'+'c'.repeat(59);
  const first=await (await a.issue(slow,'Slow','pareto')).json();
  const second=await (await a.issue(fast,'Fast','pareto')).json();
  assert.equal(first.entry.kind,'pareto');assert.equal(second.accepted,true);
  assert.equal((await (await a.get('pareto')).json()).entries.length,2);
  const improved=await (await a.issue(better,'Third','pareto')).json(); assert.equal(improved.accepted,true);
  const board=await (await a.get('pareto')).json();
  assert.deepEqual(board.entries.map(e=>e.contributor),['Third','Fast']);
  assert.equal((await (await a.get('pareto/entries/'+hash(slow))).json()).entry.contributor,'Slow');
  assert.equal((await (await a.issue(slow,'Copy','pareto')).json()).duplicate,true);
  const tie=await (await a.issue('good:8'+'z'.repeat(59),'Altered','pareto')).json();
  assert.equal(tie.accepted,false);
  const preflight=await (await a.post('check',{candidate:a.packet('good:9'+'a'.repeat(60))})).json();
  assert.equal(preflight.paretoEligible,false);
});
test('publishing a packet on both objectives keeps the first public label, with separate rankings',async()=>{
  const a=api(); const x='good:1'+'x'.repeat(49);
  const [byte,pair]=await Promise.all([a.issue(x,'Bytes'),a.issue(x,'Work count','pareto')]);
  assert.equal(byte.status,201);assert.equal(pair.status,201);
  const b=await byte.json(),p=await pair.json();
  assert.equal(b.entry.contributor,p.entry.contributor);
  const arc=await (await a.get('entries/'+hash(x))).json(); assert.equal(arc.entry.contributor,b.entry.contributor);
  assert.equal((await (await a.get('leaderboard')).json()).entries.length,1);
  assert.equal((await (await a.get('pareto')).json()).entries.length,1);
  const claimed=await (await a.issue(x,'Third','pareto')).json();
  assert.equal(claimed.duplicate,true);assert.equal(claimed.entry.contributor,arc.entry.contributor);
});
