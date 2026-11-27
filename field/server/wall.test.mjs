import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { localWallStore, d1WallStore, wallRequest } from './wall.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
const now=Date.parse('2026-11-26T05:00:00Z');
const tinyPNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j61sAAAAASUVORK5CYII=','base64');
const tinyWebP=Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v89WAAAAA==','base64');
function bundle(tie=true) {
  const battleId='battle-1',roundId='round-1',roomCode='ABC234',lockedAt=new Date(now).toISOString();
  const ranking=['x','y'].map((id,i)=>({
    position:i+1,submissionId:id,creatorId:'player-'+id,
    imageUrl:'/api/game/submissions/'+id+'/image?battleId='+battleId+'&roundId='+roundId+'&v=2026',
    scene:{layers:[]},points:(tie || !i) ? 3 : 0,medals:{gold:(tie || !i) ? 1 : 0,silver:0,bronze:0}
  }));
  const votes=[{voterId:'player-y',submissionId:'x',medal:'gold',points:3}];
  if (tie) votes.push({voterId:'player-x',submissionId:'y',medal:'gold',points:3});
  const base={schemaVersion:2,outcome:'scored',battleId,sessionId:'series',roundId,roundNumber:1,roomCode,
    kitId:'kit',prompt:'One image after another',finishedAt:lockedAt,ranking,disqualified:[],votes};
  const resultPayload={...base,lockedAt,commitment:hash(JSON.stringify({...base,lockedAt})),commitmentAlgorithm:'sha256',
    resultType:tie?'tie':'winner',winnerSubmissionIds:tie?['x','y']:['x']};
  return {battle:{id:battleId,roundId,roomCode,status:'reveal',resultPayload},
    players:[{userId:'player-x',displayName:'One'},{userId:'player-y',displayName:'Two'}]};
}
function setup(d1=false) {
  const db=new DatabaseSync(':memory:');
  for (const f of ['0000_field_archive.sql','0001_chamber_wall.sql']) db.exec(readFileSync(new URL('../drizzle/'+f,import.meta.url),'utf8'));
  db.prepare('INSERT INTO field_checkpoint VALUES (1,1,?)').run(JSON.stringify({round:37,startedAt:now-2000,closesAt:now+1000}));
  if (!d1) return {db,store:localWallStore(db)};
  function statement(sql,values=[]) {
    const native=db.prepare(sql);
    return {bind:(...args)=>statement(sql,args.map(v=>v instanceof ArrayBuffer?new Uint8Array(v):v)),
      run:()=>({meta:{changes:native.run(...values).changes}}),first:()=>native.get(...values),all:()=>({results:native.all(...values)})};
  }
  return {db,store:d1WallStore({prepare:statement,batch(stmts){
    db.exec('BEGIN');try {const rows=stmts.map(stmt=>stmt.run());db.exec('COMMIT');return rows;} catch(e){db.exec('ROLLBACK');throw e;}
  }})};
}
const mount=(store,source,body={roomCode:'ABC234',roundId:'round-1',character:'vandal',fit:'jersey'})=>
  wallRequest(new Request('https://trench.local/api/wall',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),store,source,()=>now);
const sourceFor=b=>({readGameRound:async()=>b,readGameImage:async path=>new Response(path.includes('/x/')?tinyWebP:tinyPNG,
  {headers:{'content-type':'image/png'}})}); // v41 sets this metadata when promoting a WebP draft.
const get=(path,store)=>wallRequest(new Request('https://trench.local'+path),store,{});
for(const d1 of [false,true]) {
  test((d1?'D1':'SQLite')+' freezes both joint winners, their actual artwork types and a stable receipt across duplicate requests and rematches',async()=>{
    const {db,store}=setup(d1);
    try {
      const source=sourceFor(bundle());
      const responses=await Promise.all([mount(store,source),mount(store,source)]);
      assert.deepEqual(responses.map(r=>r.status).sort(),[200,201]);
      const {work}=await responses[0].json();
      assert.equal(work.fieldRoundAtMount,37);assert.equal(work.fit,'jersey');assert.equal(work.resultType,'tie');assert.equal(work.imageUrls.length,2);
      assert.deepEqual(work.entries.map(e=>e.artist),['One','Two']);assert.equal(work.entries[0].imageSha256,hash(tinyWebP));
      const recipe=await get(work.entries[0].recipeUrl,store);
      const serialized=await recipe.text();
      assert.equal(hash(serialized),work.entries[0].recipeSha256);
      assert.deepEqual(JSON.parse(serialized).scene,bundle().battle.resultPayload.ranking[0].scene);
      const picture=await get(work.imageUrl,store);
      assert.equal(picture.headers.get('content-type'),'image/webp');assert.deepEqual(Buffer.from(await picture.arrayBuffer()),tinyWebP);
      const echo=await mount(store,{readGameRound:()=>{throw new Error('unavailable');}},
        {roomCode:'ABC234',roundId:'round-1',character:'captionist',fit:'tailored'});
      assert.equal(echo.status,200);assert.deepEqual((await echo.json()).work,work);
      assert.deepEqual((await (await get('/api/wall',store)).json()).works,[work]);
      const other=await get(work.imageUrls[1],store);assert.deepEqual(Buffer.from(await other.arrayBuffer()),tinyPNG);
      await store.cleanup(now+86400000*7);
      assert.equal(db.prepare('SELECT count(*) AS n FROM chamber_wall_piece').get().n,3);
    } finally {db.close();}
  });
}
test('incomplete, stale, altered or client-supplied results cannot publish work',async()=>{
  const {db,store}=setup();
  try {
    for (const [change,status] of [
      [b=>b.battle.status='voting',409], [b=>b.battle.resultPayload.resultType='insufficient',409],
      [b=>b.battle.resultPayload.ranking[0].points=20,422],
      [b=>b.battle.resultPayload.winnerSubmissionIds=['x'],422],
      [b=>b.battle.roundId='new-round',409]
    ]) {
      const b=bundle();change(b);assert.equal((await mount(store,sourceFor(b))).status,status);
    }
    const injected=await mount(store,sourceFor(bundle()),{roomCode:'ABC234',character:'vandal',imageUrl:'https://elsewhere/'});
    assert.equal(injected.status,400);
    assert.deepEqual((await (await get('/api/wall',store)).json()).works,[]);
  } finally {db.close();}
});
test('after a partial bitmap failure the wall stays empty, abandoned chunks expire and retry mounts every original entrant',async()=>{
  const {db,store}=setup(); const source=sourceFor(bundle(false));
  try {
    const broken={...source,readGameImage:path=>path.includes('/y/')?new Response(null,{status:503}):source.readGameImage(path)};
    assert.equal((await mount(store,broken)).status,503);
    assert.equal((await store.list(100,12)).length,0);
    assert.equal(db.prepare('SELECT count(*) AS n FROM chamber_wall_piece').get().n,2);
    await store.cleanup(now+86400001);
    assert.equal(db.prepare('SELECT count(*) AS n FROM chamber_wall_piece').get().n,0);
    const published=await mount(store,source);
    const {work}=await published.json();
    assert.equal(work.resultType,'winner');assert.equal(work.entries[1].selected,false);
    assert.deepEqual(Buffer.from(await (await get(work.entries[1].imageUrl,store)).arrayBuffer()),tinyPNG);
    const latest=await store.list(100,12);assert.equal(latest.length,1);
  } finally {db.close();}
});
test('after a field-round rollover the old hanging repairs from the archive and caches exactly its original interval',async()=>{
  const {db,store}=setup(true);
  try {
    const checkpoint=state=>db.prepare('UPDATE field_checkpoint SET state=? WHERE id=1').run(JSON.stringify(state));
    checkpoint({round:499,startedAt:now-3000,closesAt:now-2000});
    const {work:unresolved}=await (await mount(store,sourceFor(bundle()))).json();
    assert.equal(unresolved.fieldRoundAtMount,null);
    // The hanging fell exactly at the beginning of round 501. Include a large
    // indexed history to exercise binary search and roll the live clock far ahead.
    db.exec('BEGIN');
    const insert=db.prepare('INSERT INTO field_round VALUES (?,?)');
    for (let round=1;round<=1024;round++) {
      const startedAt=now+(round-501)*1000;
      insert.run(round,JSON.stringify({round,startedAt,closesAt:startedAt+1000}));
    }
    checkpoint({round:1025,startedAt:now+524000,closesAt:now+525000});
    db.exec('COMMIT');
    const {works:[resolved]}=await (await get('/api/wall',store)).json();
    assert.deepEqual(resolved,{...unresolved,fieldRoundAtMount:501});
    // Cached first exhibition no longer needs either clock source to resolve.
    db.exec('DELETE FROM field_round; DELETE FROM field_checkpoint');
    const explicit=(await (await get('/api/wall/'+resolved.id,store)).json()).work;
    assert.deepEqual(explicit,resolved);
    const duplicate=await mount(store,{readGameRound:()=>{throw new Error('offline');}});
    assert.deepEqual((await duplicate.json()).work,resolved);
  } finally {db.close();}
});

test('hanging time is pinned after image reads, refresh uses that instant, and a sleeping field claims no hanging',async()=>{
  const {db,store}=setup();
  try {
    const set=state=>db.prepare('UPDATE field_checkpoint SET state=? WHERE id=1').run(JSON.stringify(state));
    let time=now-2000, refreshed;
    const source=sourceFor(bundle()),images=source.readGameImage;
    source.readGameImage=path=>{time+=1000;return images(path);};
    const req=new Request('https://local/api/wall',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({roomCode:'ABC234',character:'vandal'})});
    const res=await wallRequest(req,store,source,()=>time,at=>{
      refreshed=at;set({round:3,startedAt:now,closesAt:now+1000});
    });
    const {work}=await res.json();
    assert.equal(refreshed,now);assert.equal(work.publishedAt,new Date(now).toISOString());assert.equal(work.fieldRoundAtMount,3);
    assert.equal(res.status,201);
    const reset=JSON.stringify({...work,fieldRoundAtMount:null});
    db.prepare('UPDATE chamber_wall_work SET record=? WHERE id=?').run(reset,work.id);
    set({round:7,startedAt:null,closesAt:null});
    for (const [r,start,end] of [[1,now-5000,now-1000],[2,now+1000,now+2000]]) {
      db.prepare('INSERT INTO field_round VALUES(?,?)').run(r,JSON.stringify({startedAt:start,closesAt:end}));
    }
    assert.equal((await store.work(work.id)).fieldRoundAtMount,null);
  } finally {db.close();}
});
test('a registered commission reveals the frozen seat on its own receipt',async()=>{
  const {db,store}=setup();
  const key='test-registry-key', room=bundle(false), source=sourceFor(room);
  const register=(auth,edition)=>wallRequest(new Request('https://trench.local/api/wall/commission',{
    method:'POST',headers:{authorization:'Bearer '+auth},body:JSON.stringify({battle:'battle-1',round:'round-1',
      fieldRound:8,inherited:'chair',seats:[{creator:'player-x',edition,resident:'vandal-native'}]})
  }),store,source,()=>now,null,key);
  try{
    assert.equal((await register('unregistered',1)).status,403);
    assert.equal((await register(key,1)).status,200);
    assert.equal((await register(key,1)).status,200);
    assert.equal((await register(key,5)).status,409);
    const {work}=await (await mount(store,source)).json();
    assert.equal(work.entries[0].artist,'Vandal · field agent');
    assert.deepEqual(work.entries.map(e=>e.editionId??null),[1,null]);
    assert.equal(work.entries[0].fieldCommission,8);
    assert.equal(work.entries[0].inherited,'chair');
    assert.equal(work.entries[0].attribution,'commission');
  }finally{db.close();}
});
