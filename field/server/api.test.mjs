import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {fieldRequest} from './api.mjs';
import {localStore} from './local-store.mjs';

function studio() {
  const db = new DatabaseSync(':memory:');
  const store = localStore(db);
  let now = 1000000;
  async function request(path, form, origin) {
    const options = form ? {method:'POST',headers:{'content-type':'application/json',...(origin ? {origin} : {})},body:JSON.stringify(form)} : {};
    const resp=await fieldRequest(new Request('https://field.example/api/'+path,options),store,()=>now);
    return {status:resp.status,data:await resp.json()};
  }
  return {request, skip(ms){now+=ms;},db};
}

test('real API: same human slot in two tabs, queued roster, absence, archive and resumed world', async () => {
  const {request,skip,db} = studio();
  const first=(await request('state')).data;
  assert.equal(first.round,1);
  const entry={round:1,role:'cook',motif:'chair',move:'place'};
  const attempts=await Promise.all([request('play',entry),request('play',entry)]);
  assert.deepEqual(attempts.map(a=>a.status).sort(),[200,409]);
  for(const id of ['graft','lobo','console']) await request('active',{id,active:false});
  skip(60000+105000*2);
  const returned=(await request('state')).data;
  assert.equal(returned.round,4);
  assert.equal(returned.duration,105);
  const records=(await request('archive')).data.rounds;
  assert.deepEqual(records.map(r=>r.round),[3,2,1]);
  assert.equal(records.at(-1).authorId,'guest');
  assert.equal((await request('play',entry)).status,409);
  await request('active',{id:'avo',active:false});
  skip(105000+3600000);
  assert.equal((await request('state')).data.paused,true);
  await request('active',{id:'lobo',active:true});
  assert.equal((await request('state')).data.duration,105);
  assert.equal((await request('archive')).data.rounds.length,4);
  db.close();
});

test('archive can be paged without overlapping IDs after extended unattended time', async () => {
  const {request,skip,db}=studio();
  await request('state');
  skip(60000 * 255);
  assert.equal((await request('state')).status,503);
  assert.equal((await request('state')).data.round,256);
  let before=256;
  const ids=[];
  for (;;) {
    const response=await request('archive?before='+before);
    const page=response.data;
    ids.push(...page.rounds.map(r=>r.round));
    if (!page.more) break;
    before=ids.at(-1);
  }
  assert.equal(ids.length,255);
  assert.equal(new Set(ids).size,255);
  assert.equal(ids.at(-1),1);
  assert.equal((await request('archive?before=-1')).status,400);
  db.close();
});

test('field forms validate origin and choices before any lasting change', async () => {
  const {request,db}=studio();
  assert.equal((await request('active',{id:'avo',active:false},'https://elsewhere.example')).status,403);
  assert.equal((await request('active',{id:'ann',active:false})).status,409);
  assert.equal((await request('play',{round:1,role:'x'})).status,409);
  const scene=(await request('state')).data;
  assert.equal(scene.human,null);
  assert.ok(scene.roster.every(r=>r.nextActive));
  db.close();
});
