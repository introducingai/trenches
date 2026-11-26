import assert from 'node:assert/strict';
import test from 'node:test';
import { makeSurgerySource, surgeryStatus } from './surgery-source.mjs';

const env = {MEME_SURGERY_SERVICE_TOKEN:'test-original-service'};
const url = 'https://field.invalid/api/surgery/room?code=DRY246';
const imagePath = '/api/game/submissions/fixture-id/image?battleId=b-91&roundId=r-1&v=2026-11-26T01%3A02%3A03.000Z';
test('gateway reads only the official service and exposes no composing players or ballots', async () => {
  const mockFetch = async (target, options) => {
    assert.equal(target,'https://meme-surgery-workflow.z3c4.chatgpt.site/api/game/rooms/DRY246');
    assert.equal(options.method,'GET');
    assert.equal(options.redirect,'manual');
    const headers = new Headers(options.headers);
    assert.equal(headers.get('oai-sites-authorization'),'Bearer test-original-service');
    assert.equal(headers.get('authorization'),null);
    assert.equal(headers.get('cookie'),null);
    return Response.json({battle:{roomCode:'DRY246',id:'b-91',roundId:'r-1',roundNumber:1,status:'voting',
      resultPayload:{resultType:'winner'}},players:[{displayName:'Guest'}],submissions:[{id:'hidden'}],votes:[]});
  };
  const status = await surgeryStatus(new Request(url,{headers:{'authorization':'Bearer guest-seat','cookie':'browser=set'}}),makeSurgerySource(env,mockFetch));
  assert.equal(status.status,200);
  assert.deepEqual(await status.json(),{roomCode:'DRY246',roundId:'r-1',roundNumber:1,phase:'voting',outcome:null});
});
test('poster reader pins destination, route, accepted MIME and original query parameters', async () => {
  let calls=0;
  const source=makeSurgerySource(env,async target=>{
    calls++;
    assert.equal(new URL(target).origin,'https://meme-surgery-workflow.z3c4.chatgpt.site');
    return new Response(new Uint8Array([1]),{headers:{'content-type':'image/png'}});
  });
  assert.equal((await source.readGameImage(imagePath)).status,200);
  for (const value of ['https://example.invalid'+imagePath,'/api/game/rooms/DRY246',imagePath+'&external=1',imagePath+'&v=another','/api/game/submissions/x/image']) {
    await assert.rejects(source.readGameImage(value),/Invalid original/);
  }
  assert.equal(calls,1);
  const malformed=makeSurgerySource(env,async()=>new Response('not a raster',{headers:{'content-type':'text/html'}}));
  await assert.rejects(malformed.readGameImage(imagePath),/Unsupported/);
});
test('unknown or unreachable original rooms return meaningful status without following redirects', async () => {
  const req = new Request(url);
  assert.equal((await surgeryStatus(req,makeSurgerySource(env,async()=>new Response(null,{status:404})))).status,404);
  assert.equal((await surgeryStatus(req,makeSurgerySource(env,async()=>new Response(null,{status:302,headers:{location:'https://other.invalid'}})))).status,503);
  assert.equal((await surgeryStatus(req,makeSurgerySource({},()=>assert.fail('should not fetch')))).status,503);
  assert.equal((await surgeryStatus(new Request(url.replace('DRY246','invalid')),makeSurgerySource(env,()=>assert.fail('should not fetch')))).status,400);
});
test('official battle UUID resolves to its canonical room code and mismatched IDs are rejected', async () => {
  const id = '02052c3a-9d17-4574-9f16-d3a6037d664a';
  const official = {id,roomCode:'DRY246',roundId:'r-1',roundNumber:3,status:'waiting'};
  const sourceFor = battle => makeSurgerySource(env,async target=>{
    assert.equal(target,'https://meme-surgery-workflow.z3c4.chatgpt.site/api/game/rooms/'+id);
    return Response.json({battle});
  });
  const req = new Request(url.replace('DRY246',id.toUpperCase()));
  assert.deepEqual(await (await surgeryStatus(req,sourceFor(official))).json(),{
    roomCode:'DRY246',roundId:'r-1',roundNumber:3,phase:'waiting',outcome:null
  });
  for (const b of [{...official,id:crypto.randomUUID()},{...official,roomCode:'/bad/'}]) {
    assert.equal((await surgeryStatus(req,sourceFor(b))).status,503);
  }
});
