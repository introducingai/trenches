import test from 'node:test';
import assert from 'node:assert/strict';
import {withMotionResearch} from './router.mjs';
const origin='https://test.example';
const app=withMotionResearch({base:{fetch:async()=>new Response('<nav aria-label="Proof navigation">old</nav>')},
  exchange:async()=>new Response('work'),predictors:async()=>new Response('profile'),
  files:{'/proof/round-one.html':{data:'motion',type:'text/html; charset=utf-8'}}});
test('Motion is embed-safe on Strata and discoverable from the prior rounds',async()=>{
  const r=await app.fetch(new Request(origin+'/proof/round-1?embed=strata'));
  assert.equal(await r.text(),'motion');
  assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'self' https:\/\/strata-market.z3c4.chatgpt.site/);
  assert.equal((await app.fetch(new Request(origin+'/proof/round-1',{method:'POST'}))).status,405);
  assert.match(await (await app.fetch(new Request(origin+'/proof/round-0'))).text(),/round-1/);
  assert.equal(await (await app.fetch(new Request(origin+'/api/proof/round-1/work'))).text(),'work');
  assert.equal(await (await app.fetch(new Request(origin+'/api/proof/round-1/predictors'))).text(),'profile');
});
