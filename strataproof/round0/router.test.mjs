import test from 'node:test';
import assert from 'node:assert/strict';
import {withRoundZero} from './router.mjs';
const url = 'https://research.example';
function example() {
  return withRoundZero({
    files:{'/proof-watch.html':{type:'text/html',data:'Watch'},'/proof/tree-explorer.mjs':{type:'text/javascript',data:'export {}'}},
    legacy:{fetch:async()=>new Response('<a href="#rounds">Rounds</a>')},
    proposals:async()=>new Response('propose'),
    round:async(_,env,ctx)=> new Response(String(env.bound && ctx.active))
  });
}
test('Round 0 can be embedded only by the intended storefront or same origin',async()=>{
  const app=example();
  for (const path of ['/proof','/proof/round-0?embed=strata','/proof/round-0/']) {
    const r=await app.fetch(new Request(url+path));
    assert.equal(await r.text(),'Watch');
    assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'self' https:\/\/strata-market\.z3c4\.chatgpt\.site/);
  }
  const head=await app.fetch(new Request(url+'/proof',{method:'HEAD'}));
  assert.equal(await head.text(),'');
  assert.equal((await app.fetch(new Request(url+'/proof',{method:'POST'}))).status,405);
});
test('context passes to the actual worker, community briefs are separate, and legacy home links to Round 0',async()=>{
  const app=example(); const fetch=path=>app.fetch(new Request(url+path),{bound:true},{active:true});
  assert.equal(await (await fetch('/api/proof/round-0/start')).text(),'true');
  assert.equal(await (await fetch('/api/proof/problems')).text(),'propose');
  assert.match(await (await fetch('/')).text(),/Watch Round 0/);
  assert.equal(await (await fetch('/proof/tree-explorer.mjs')).text(),'export {}');
});
