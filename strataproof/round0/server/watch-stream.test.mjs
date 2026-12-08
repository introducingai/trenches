import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoundHandler} from './watch-stream.mjs';

class Bucket {
  value=null;
  writes=0;
  async get() {
    const value=this.value;
    if (!value) return null;
    return {etag:value.etag, json:async()=>JSON.parse(value.body)};
  }
  async put(_,body,{onlyIf}) {
    if (onlyIf instanceof Headers ? this.value !== null : onlyIf.etagMatches !== this.value?.etag) return null;
    const etag=String(++this.writes);
    this.value={etag, body};
    return {etag};
  }
}

function setup(options={}) {
  const bucket=new Bucket();
  const replay={runId:'local-test',startedAt:'2026-12-07T00:00:00Z',finishedAt:'2026-12-07T00:00:01Z',events:[],result:{savedBytes:128}};
  const tasks=[],steps=[];
  let now=Date.parse('2026-12-07T12:00:00Z');
  const mockStage=async (stage, outputs) => {
    assert.deepEqual(Object.keys(outputs), ['archive','solve','verify'].slice(0,['archive','solve','verify'].indexOf(stage)));
    steps.push(stage);
    return {worker:stage==='verify'?'verifier':'solver',kind:stage,summary:stage+' finished',output:{stage}};
  };
  const handle=createRoundHandler({stages:['archive','solve','verify'],replay,executeStage:mockStage,
    paceMs:0,pause:async()=>{},clock:()=>now,...options});
  const request=(path='',method='GET',extra={})=>new Request('https://unit.example/api/proof/round-0'+path,{method,...extra});
  async function call(path='',method='GET',extra={}) {
    const response=await handle(request(path,method,extra),{BUCKET:bucket},{waitUntil:promise=>tasks.push(promise)});
    return {status:response.status,json:await response.json()};
  }
  return {bucket,handle,request,call,steps,settle:()=>Promise.all(tasks),tick:ms=>{now+=ms;}};
}

test('read-only initial replay; independent viewers share real stages and preserve separate replay',async()=>{
  const s=setup();
  const initial=await s.call();
  assert.equal(initial.json.status,'replay');
  assert.equal(initial.json.canStart,true);
  assert.equal(s.bucket.writes,0);
  const starts=await Promise.all(Array.from({length:12},()=>s.call('/start','POST')));
  const ids=new Set(starts.map(x=>x.json.runId));
  assert.equal(ids.size,1);
  await s.settle();
  const live=(await s.call()).json;
  assert.equal(live.status,'complete');
  assert.equal(live.source,'hosted-workers');
  assert.deepEqual(s.steps,['archive','solve','verify']);
  assert.deepEqual(live.result,{stage:'verify'});
  assert.deepEqual(live.events.map(x=>x.id),[1,2,3,4,5,6,7]);
  assert.equal(live.canStart,false);
  assert.equal((await s.call('/replay')).json.status,'replay');
  assert.equal((await s.call('/history/'+live.runId)).json.runId,live.runId);
  const prior=await s.call('/start','POST');
  assert.equal(prior.json.runId,live.runId);
});

test('bounded recent history, UTC quota, and cooldown apply globally',async()=>{
  const s=setup({dailyCap:2,cooldownMs:100});
  let original=(await s.call('/start','POST')).json.runId;
  await s.settle();
  s.tick(100);
  const second=(await s.call('/start','POST')).json;
  await s.settle();
  assert.notEqual(second.runId, original);
  assert.equal((await s.call('/history/'+original)).json.status,'complete');
  s.tick(100);
  assert.equal((await s.call('/start','POST')).json.runId,second.runId);
  assert.equal((await s.call()).json.nextStartAt,'2026-12-08T00:00:00.000Z');
  s.tick(86400000);
  assert.equal((await s.call()).json.canStart,true);
  for (let i=0;i<7;i++) {
    await s.call('/start','POST'); await s.settle(); s.tick(86400000);
  }
  assert.equal((await s.call()).json.recent.length,6);
  assert.equal((await s.call('/history/'+original)).status,404);
});

test('expired leases can be reclaimed, and interrupted execution cannot overwrite its successor',async()=>{
  let first=true, release;
  const hold=new Promise(resolve=>{release=resolve;});
  const s=setup({leaseMs:5,executeStage:async(stage)=>{
    if (first){first=false; await hold;}
    return {worker:'verifier',kind:'check',summary:'checked',output:{stage}};
  }});
  await s.call('/start','POST');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal((await s.call()).json.events.length,2);
  await s.call('/advance','POST');
  s.tick(6);
  await s.call('/advance','POST');
  await new Promise(resolve=>setImmediate(resolve));
  const sealed=(await s.call()).json;
  assert.equal(sealed.status,'complete');
  release();
  await s.settle();
  assert.deepEqual((await s.call()).json,sealed);
  assert.equal(sealed.events.filter(e=>e.worker==='verifier').length,3);
});

test('stage failure is recorded, indeterminate storage reads cannot invent a hosted run',async()=>{
  const s=setup({executeStage:async()=>{throw Error('private diagnostic');}});
  await s.call('/start','POST'); await s.settle();
  assert.equal((await s.call()).json.status,'failed');
  assert.equal(JSON.stringify((await s.call()).json).includes('private diagnostic'), false);
  const failing={BUCKET:{async get(){throw Error('store');}}};
  const backup=await (await s.handle(s.request(),failing,{})).json();
  assert.equal(backup.status,'replay'); assert.equal(backup.canStart,false);
  assert.equal((await s.handle(s.request('/start','POST'),failing,{})).status,503);
  assert.equal((await s.handle(s.request('/start','POST'),{},{})).status,503);
});

test('only explicit POST can start work and no client-controlled fixture or cross-site dispatch is accepted',async()=>{
  const s=setup();
  assert.equal((await s.call('/start')).status,405);
  assert.equal((await s.call('/start','POST',{headers:{'Sec-Fetch-Site':'cross-site'}})).status,403);
  assert.equal((await s.call('/start','POST',{body:'x', headers:{'content-length':'1'}})).status,400);
  assert.equal((await s.call('/advance','POST')).json.status,'replay');
  assert.equal(s.bucket.writes,0);
  assert.equal((await s.call('/history/no')).status,404);
});
