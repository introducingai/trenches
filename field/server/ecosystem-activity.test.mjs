import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {localStore} from './local-store.mjs';
import {localPress} from './press.mjs';
import {activityPath,ecosystemActivity} from './ecosystem-activity.mjs';
import pilot from '../fixtures/cutroom-replay.json' with {type:'json'};

const req=method=>new Request('https://field.example'+activityPath,{method,headers:{origin:'https://strata-market.z3c4.chatgpt.site'}});
const now=Date.parse('2026-11-30T18:00:00Z');
function local(t) {
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  localStore(db);
  return db;
}
test('the empty archive contains only documented chain receipts and the explicitly recorded pilot', async t=>{
  const db=local(t);
  const response=await ecosystemActivity(req('GET'),localPress(db),now);
  assert.equal(response.headers.get('access-control-allow-origin'),'*');
  const feed=await response.json();
  assert.deepEqual(feed.status,{field:'ok',wall:'ok',themes:'ok',broadcast:'ok',chain:'recorded'});
  assert.deepEqual(feed.events.map(e=>e.kind),['wall','chain','chain']);
  assert.equal(feed.events[0].id,'wall:'+pilot.work.id);
  for(const event of feed.events.filter(e=>e.kind==='chain'))assert.match(event.url,/^https:\/\/robinhoodchain\.blockscout\.com\/tx\/0x[a-f0-9]{64}$/);
  assert.equal(feed.generatedAt,'2026-11-30T18:00:00.000Z');
});
test('a persisted public action appears immediately, the pilot deduplicates, credentials and unfinished commissions stay out',async t=>{
  const db=local(t), driver=localPress(db);
  db.prepare('INSERT INTO field_round VALUES (?,?)').run(9,JSON.stringify({headline:'Lobo relayed the banner',detail:'At the bend',closesAt:now,private:'NEVER-PUBLISH'}));
  const work={...pilot.work,publishedAt:new Date(now-1000).toISOString()};
  db.prepare('INSERT INTO chamber_wall_work VALUES (1,?,?,?,?)').run('NEVER-PUBLISH','NEVER-PUBLISH','NEVER-PUBLISH',JSON.stringify(work));
  db.exec('CREATE TABLE theme_commissions (seq INTEGER PRIMARY KEY, id TEXT, capability TEXT, hanging TEXT)');
  const id=crypto.randomUUID(), pending=crypto.randomUUID();
  const insert=db.prepare('INSERT INTO theme_commissions VALUES (?,?,?,?)');
  insert.run(1,id,'NEVER-PUBLISH',JSON.stringify({trialRound:1,theme:{title:'Ferry'},brief:'Lost property'}));
  insert.run(2,pending,'NEVER-PUBLISH',null);
  db.exec('CREATE TABLE cutroom_sheet (id TEXT,started INTEGER,opening TEXT,revision TEXT,vote TEXT,reveal TEXT)');
  const sheet=db.prepare('INSERT INTO cutroom_sheet VALUES (?,?,?,?,?,?)');
  sheet.run('a'.repeat(64),now-2000,JSON.stringify({endsAt:now+2000,brief:'An observed session',papers:[{creator:'NEVER-PUBLISH'}]}),null,null,null);
  sheet.run('b'.repeat(64),now-4000,JSON.stringify({endsAt:now-1000,brief:'Expired'}),null,null,null);
  const feed=await (await ecosystemActivity(req('GET'),driver,now)).json();
  assert.equal(feed.events[0].title,'Lobo relayed the banner');
  assert.match(feed.events[0].url,/field\?round=9#archive$/);
  assert.match(feed.events[1].url,/#chamber-wall\/1$/);
  assert.equal(feed.events[2].title,'An observed session');
  assert.equal(feed.events.filter(e=>e.source==='Cut Room broadcast').length,1);
  assert.equal(feed.events.at(-1).occurredAt,null);
  assert.match(feed.events.at(-1).url,new RegExp(id+'$'));
  assert.equal(feed.events.filter(e=>e.kind==='wall').length,2);
  assert.doesNotMatch(JSON.stringify(feed),new RegExp('NEVER-PUBLISH|Expired|'+pending));
});
test('allows read-only cross-site requests and preserves evidence if a live source goes offline',async()=>{
  const offline={first(){throw Error('DB unavailable');}};
  for(const [method,code] of [['HEAD',200],['OPTIONS',204],['POST',405]]) {
    const response=await ecosystemActivity(req(method),offline,now);
    assert.equal(response.status,code);assert.equal(response.headers.get('access-control-allow-origin'),'*');
    if(method!=='POST')assert.equal(await response.text(),'');
  }
  const response=await ecosystemActivity(req('GET'),offline,now);
  assert.equal(response.headers.get('cache-control'),'no-store');
  const feed=await response.json();
  assert.equal(feed.status.wall,'unavailable');assert.equal(feed.status.chain,'recorded');
  assert.equal(feed.events.length,3);
});
