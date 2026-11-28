import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {localPress,pressRequest} from './press.mjs';

test('a staged commission commits to four drafts before calculating and revealing the edits',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const store=localPress(db);
  const url='https://local.test/api/press';
  function post(path,body){
    return pressRequest(new Request(url+path,{method:'POST',headers:{Origin:'https://local.test'},body:JSON.stringify(body)}),store);
  }
  const config=await (await pressRequest(new Request(url),store)).json();
  const issue=await post('/start',{brief:config.briefs[0],staged:true});
  assert.equal(issue.status,201);
  const initial=await issue.json(),auth={id:initial.id,key:initial.key};
  const stored=()=>JSON.parse(db.prepare('SELECT round FROM press_games WHERE id=?').get(auth.id).round);
  assert.equal(initial.phase,'draft');
  assert.equal(initial.rule,undefined);
  assert.equal(initial.entries.length,4);
  for(const paper of initial.entries)assert.deepEqual(Object.keys(paper).sort(),['draft','seat']);
  assert.deepEqual(stored().entries,initial.entries);

  const picks=['A','B','C'];
  assert.equal((await post('/vote',{...auth,picks})).status,409);
  assert.equal((await post('/revise',{...auth,key:'not this ballot'})).status,403);
  const reveals=await Promise.all([post('/revise',auth),post('/revise',auth)]);
  assert.deepEqual(reveals.map(r=>r.status),[200,200]);
  const [revealed,retry]=await Promise.all(reveals.map(r=>r.json()));
  assert.deepEqual(revealed,retry);
  assert.equal(revealed.phase,'revised');
  assert.ok(revealed.rule);
  assert.deepEqual(revealed.entries.map(({seat,draft})=>({seat,draft})),initial.entries);
  for(const paper of revealed.entries)assert.deepEqual(Object.keys(paper).sort(),['draft','recipe','seat']);
  assert.ok(stored().entries.every(p=>p.halfway.alternatives.length>=3));

  const result=await (await post('/vote',{...auth,picks})).json();
  assert.equal(result.record.schema,'trenches/press-result/4');
  assert.equal(result.record.entries.length,4);
  assert.deepEqual(result.record.entries.map(({seat,draft,recipe})=>({seat,draft,recipe})),revealed.entries);
  assert.deepEqual(await (await post('/revise',auth)).json(),revealed);
  assert.deepEqual(await (await pressRequest(new Request(url+'/results/'+auth.id),store)).json(),result);
});
