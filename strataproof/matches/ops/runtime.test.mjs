import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {buildFleetExpression} from './pack.mjs';
import {replay} from './replay.mjs';
const root=process.env.STRATA_FLEET_TEST_ROOT || fileURLToPath(new URL('../../',import.meta.url));
const expression=await buildFleetExpression(root);
const handler=(await import('data:text/javascript;base64,'+Buffer.from('export default '+expression).toString('base64'))).default;

function memory() {
  let body=null,revision=0;
  return {async get(){const snapshot=body;return body===null?null:{etag:String(revision),json:async()=>JSON.parse(snapshot)};},
    async put(key,data,{onlyIf}) {
      if(onlyIf instanceof Headers?body!==null:String(revision)!==onlyIf.etagMatches) return null;
      body=data;return {etag:String(++revision)};
    }};
}
const url='https://studio.invalid/api/proof/fleet';
const request=(bucket,path='',init)=>handler(new Request(url+path,init),{BUCKET:bucket});
const post={method:'POST'};
const initial=Date.parse('2026-12-07T18:00:00Z');

test('Seven hosted jobs replay through the pinned original Node engine; retries, cap, altered evidence',async t=>{
  t.mock.timers.enable({apis:['Date'],now:initial});
  const store=memory();
  const rules=await (await request(store,'/rules.json')).json();
  assert.equal(rules.jobs.length,7);
  let before=await (await request(store)).json();
  assert.equal(before.completed,0);
  for(let i=0;i<7;i++) {
    const runs=await Promise.all([request(store,'/run',post),request(store,'/run',post)]);
    assert.equal(runs.filter(x=>x.status===201).length,1);
    const after=await (await request(store)).json();
    assert.equal(after.completed,i+1);
    const stored=await (await request(store,'/receipts/'+after.latest.receiptSha256+'.json')).json();
    assert.equal((await replay(stored,after.latest.receiptSha256,root)).verified,true);
    stored.evidence.rawCalls+=1;
    await assert.rejects(replay(stored,after.latest.receiptSha256,root));
    const duplicate=await (await request(store,'/run',post)).json();
    assert.equal(duplicate.completed,i+1);
    if(i<6){
      assert.equal(duplicate.state,'waiting');
      const opening=Date.parse(after.nextEligibleAt);
      t.mock.timers.setTime(opening-1);
      assert.equal((await (await request(store,'/run',post)).json()).completed,i+1);
      t.mock.timers.setTime(opening);
    } else assert.equal(duplicate.state,'complete');
  }
});

test('Unknown/malformed inputs cannot start compute; unconfigured storage fails explicitly',async t=>{
  t.mock.timers.enable({apis:['Date'],now:initial});
  const store=memory();
  assert.equal((await request(store,'/run')).status,405);
  assert.equal((await request(store,'/run?iteration=2',post)).status,400);
  assert.equal((await request(store,'/run',{...post,body:'x'})).status,400);
  assert.equal((await request(store,'/receipts/'+('0'.repeat(64))+'.json')).status,404);
  assert.equal((await request(null,'/run',post)).status,503);
  assert.equal((await request(store,'/extra')).status,404);
  assert.equal((await (await request(store)).json()).completed,0);
});

test('A failed publication cannot record a partial run and an expired lease is retryable',async t=>{
  t.mock.timers.enable({apis:['Date'],now:initial});
  const store=memory(),original=store.put;
  let writes=0;
  store.put=async(...args)=>{if(++writes===2) throw Error('storage unavailable'); return original(...args);};
  assert.equal((await request(store,'/run',post)).status,503);
  assert.equal((await (await request(store)).json()).state,'running');
  assert.equal((await (await request(store,'/run',post)).json()).completed,0);
  t.mock.timers.setTime(initial+120000);
  assert.equal((await request(store,'/run',post)).status,201);
  assert.equal((await (await request(store)).json()).completed,1);
});
