import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash, createPublicKey, verify} from 'node:crypto';
import {buildPQ01Expression,readRules} from './pack.mjs';
import {createPQHandler} from './runtime.mjs';
import {createEngine} from './engine.mjs';
import {pqCrypto} from './crypto/vendor.mjs';
import {replay} from './replay.mjs';

function storage() {
  let data, version = 0;
  return {async get() { const bytes = data; return data ? {etag:String(version),json:async()=>JSON.parse(bytes)} : null; },
    async put(key,bytes,options) {
      if (options.onlyIf instanceof Headers ? data !== undefined : options.onlyIf.etagMatches !== String(version)) return null;
      data = bytes;
      return {etag:String(++version)};
    }};
}
const root = 'https://example.test/api/proof/pq01';
const call = (handler,bucket,path='',method='GET',options={}) => handler(new Request(root+path,{method,...options}),{BUCKET:bucket});
test('freeze, draw, resume and retry are bounded and preserve one content-addressed receipt', async () => {
  const rules = await readRules(), bucket = storage(), engine = createEngine(pqCrypto);
  const seed = '98'.repeat(32);
  let draws = 0;
  const handler = createPQHandler(rules,engine,{draw:()=>{draws++;return seed;}});
  assert.equal((await call(handler,bucket,'/draw','POST')).status,409);
  assert.equal((await call(handler,bucket,'/run','POST')).status,409);
  assert.equal((await call(handler,undefined)).status,503);
  assert.equal((await call(handler,bucket,'/run?seed=1','POST')).status,400);
  assert.equal((await call(handler,bucket,'/draw','POST',{body:'1'})).status,400);
  assert.equal((await call(handler,bucket,'/freeze','GET')).status,405);
  const emptyStream = new ReadableStream({start(stream) { stream.close(); }});
  const streamResult = await call(handler,storage(),'/freeze','POST',{body:emptyStream,duplex:'half'});
  assert.equal(streamResult.status,201);
  const list = await Promise.all([call(handler,bucket,'/freeze','POST'),call(handler,bucket,'/freeze','POST')]);
  assert.equal(list.filter(r=>r.status===201).length,1);
  assert.equal((await (await call(handler,bucket)).json()).seed,null);
  assert.equal(draws,0);
  const draw=await (await call(handler,bucket,'/draw','POST')).json();
  assert.equal(draw.state,'drawn');
  assert.equal(draw.seed,seed);
  await call(handler,bucket,'/draw','POST');
  assert.equal(draws,1);
  const contenders = await Promise.all([call(handler,bucket,'/run','POST'),call(handler,bucket,'/run','POST')]);
  assert.equal(contenders.filter(r=>r.status===201).length,1);
  let state = await (await call(handler,bucket)).json();
  assert.equal(state.cursor,rules.signaturesPerStep);
  for (let i=0;i<40 && state.state !== 'complete';i++) {
    const latest = await call(handler,bucket,'/run','POST');
    assert.equal(latest.status,201);
    state = await latest.json();
  }
  assert.equal(state.state,'complete');
  const result = await (await call(handler,bucket,'/receipts/'+state.latest.receiptSha256+'.json')).json();
  const checked = await replay(result,state.latest.receiptSha256);
  assert.equal(checked.verified,true);
  assert.equal(checked.measured[0].mldsaVerifications, checked.actionCount);
  assert.equal(checked.measured[1].mldsaVerifications,3);
  assert.equal(checked.measured[0].rejectedControls.length,4);
  const repeated = await (await call(handler,bucket,'/run','POST')).json();
  assert.equal(repeated.latest.receiptSha256,state.latest.receiptSha256);
  const rawKeyPrefix = Buffer.from('308207b2300b0609608648016503040312038207a100','hex');
  for (const {batches} of result.evidence.entries) for (const batch of batches) {
    const pk = Buffer.from(result.evidence.spec.publicKeys[batch.signer],'hex');
    const key = createPublicKey({format:'der',type:'spki',key:Buffer.concat([rawKeyPrefix,pk])});
    assert.ok(verify(null,Buffer.from(batch.root,'hex'),key,Buffer.from(batch.sig,'hex')));
  }
  const damaged = structuredClone(result);
  damaged.evidence.entries[1].batches[0].items[0].index += 64;
  damaged.sha256 = createHash('sha256').update(JSON.stringify(damaged.evidence)).digest('hex');
  await assert.rejects(replay(damaged,damaged.sha256), /frozen strategy/);
  const newRelease = createPQHandler({...rules,rulesSha256:'99'.repeat(32)},engine);
  assert.equal((await call(newRelease,bucket)).status,409);
});
test('assembled Worker expression loads without runtime imports', async () => {
  const handler = Function('return '+await buildPQ01Expression())();
  const result = await (await call(handler,storage(),'/rules.json')).json();
  assert.equal(result.rulesSha256,(await readRules()).rulesSha256);
});
