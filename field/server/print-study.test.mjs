import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {localStudy, d1Study, studyRequest} from './print-study.mjs';
import {materials} from './study-materials.mjs';
import {courtMaterials} from './court-study-materials.mjs';

const path='/api/print-study';
function client(store,pathBase=path,now=Date.now){
  return async (action='',token='',body=null,overrides={})=>{
    const headers={...(token?{authorization:'Bearer '+token}:{}),...(body===null?{}:{'content-type':'application/json'}),...overrides};
    const request=new Request('http://study.test'+pathBase+action,{
      method:body===null?'GET':'POST',headers,...(body===null?{}:{body:JSON.stringify(body)})
    });
    const res=await studyRequest(request,store,now);
    return {status:res.status,...await res.json()};
  };
}
function answers(questions){
  const correctPrint=materials.rooms.find(r=>r.plan===questions.plans[0]).print;
  return {printChoice:questions.prints.indexOf(correctPrint),cue:'I followed the bend.',
    guesses:questions.makerPrints.map(print=>materials.makers.find(m=>m.print===print).role)};
}
// Use real SQLite statements and the D1 binding's result shape, never a shared DB.
function memoryD1(db){
  return {withSession(constraint){
    assert.equal(constraint,'first-primary');
    return {prepare(sql){
      const prepared=db.prepare(sql);
      function statement(args=[]){return {bind:(...bound)=>statement(bound),
        first:async()=>prepared.get(...args)??null,all:async()=>({results:prepared.all(...args)}),run:async()=>prepared.run(...args)};}
      return statement();
    }};
  }};
}
for(const adapter of ['sqlite','d1']){
  test(adapter+': independent blind sessions, retries and five-response limit',async t=>{
    const db=new DatabaseSync(':memory:');t.after(()=>db.close());
    const request=client(adapter==='sqlite'?localStudy(db):d1Study(memoryD1(db)));
    assert.equal((await request()).completed,0);
    assert.equal((await request('/start','',{}, {origin:'https://other.test'})).status,403);
    assert.equal((await request('/start','',{}, {'content-type':'text/plain'})).status,415);
    assert.equal((await request('/submit','',{})).status,401);
    const sessions=await Promise.all(Array.from({length:7},()=>request('/start','',{})));
    assert.equal(new Set(sessions.map(s=>s.token)).size,7);
    const [first,tooLate,...others]=sessions;
    const repeated=await request('/start',first.token,{});
    assert.deepEqual(first,repeated);
    assert.equal((await request()).completed,0);
    assert.deepEqual(Object.keys(first.questions).sort(),['makerBrief','makerPrints','midpoint','names','plans','prints','roomBrief']);
    assert.equal((await request('',first.token+'0')).status,401);
    assert.equal((await request('', '0'.repeat(32)+'.'+'0'.repeat(64))).status,401);
    const a=answers(first.questions);
    for(const invalid of [{...a,guesses:[]},{...a,cue:' '},{...a,cue:'a'.repeat(181)},{...a,printChoice:2}]){
      assert.equal((await request('/submit',first.token,invalid)).status,422);
    }
    assert.equal((await request('/submit',first.token,{...a,cue:'a'.repeat(2100)})).status,413);
    assert.equal((await request('/submit',first.token,a)).completed,1);
    const retry=await request('/submit',first.token,{...a,printChoice:1-a.printChoice});
    assert.equal(retry.completed,1);assert.equal(retry.submitted,true);
    assert(!('report' in retry));assert(!('answers' in retry));
    assert(!('questions' in await request('/start',first.token,{})));
    const completed=await Promise.all(others.map(s=>{
      const other=answers(s.questions);
      other.printChoice=1-other.printChoice;
      other.guesses=other.guesses.map((_,i)=>other.guesses[(i+1)%other.guesses.length]);
      return request('/submit',s.token,other);
    }));
    assert.equal(completed.filter(s=>s.submitted).length,4);
    const closed=await request();
    assert.equal(closed.completed,5);assert.equal(closed.closed,true);
    assert.equal(closed.report.roomMatches,1);assert.equal(closed.report.makerMatches,4);assert.equal(closed.report.makerTrials,20);
    assert.equal(closed.report.answers.length,5);assert(closed.report.answers.every(a=>a.cue==='I followed the bend.'));
    assert(closed.report.residents.every(r=>r.correct===1));
    assert(!JSON.stringify(closed).includes(first.token.split('.')[0]));
    assert.equal((await request('/submit',tooLate.token,answers(tooLate.questions))).submitted,false);
    assert(!('token' in await request('/start','',{})));
  });
}
test('the eight blind assets are distinct, content-addressed and usable offline',async()=>{
  const files=[...materials.rooms.flatMap(r=>[r.plan,r.print]),...materials.makers.map(r=>r.print)];
  assert.equal(new Set(files).size,8);
  for(const file of files){
    assert.match(file,/^\/study-[a-f0-9]{20}\.webp$/);
    const data=await readFile(new URL('../web'+file,import.meta.url));
    assert.equal('/study-'+createHash('sha256').update(data).digest('hex').slice(0,20)+'.webp',file);
    assert.equal(data.subarray(8,12).toString(),'WEBP');
  }
});

function treatment(questions){
  const arms=['visible','hidden'].filter(arm=>questions.prints.every(print=>courtMaterials.rooms.some(r=>r[arm]===print)));
  assert.equal(arms.length,1);
  return arms[0];
}
function courtAnswers(questions){
  const arm=treatment(questions);
  const target=courtMaterials.rooms.find(room=>room.plan===questions.plans[0]);
  return {printChoice:questions.prints.indexOf(target[arm]),cue:'One opening sat far from the rest.',
    guesses:questions.makerPrints.map(print=>materials.makers.find(m=>m.print===print).role)};
}
for(const adapter of ['sqlite','d1']){
  test(adapter+': court readers see one balanced treatment, stay blind and stay separate from v1',async t=>{
    const db=new DatabaseSync(':memory:');t.after(()=>db.close());
    const store=adapter==='sqlite'?localStudy(db):d1Study(memoryD1(db));
    let now=10;
    const courts=client(store,path+'/courts',()=>now);
    const old=client(store);
    const v1=await old('/start','',{});
    assert.equal((await courts('',v1.token)).status,401);
    const sessions=await Promise.all(Array.from({length:5},()=>courts('/start','',{})));
    for(const session of sessions){
      assert.equal(session.status,200);
      assert.deepEqual(Object.keys(session.questions).sort(),['makerBrief','makerPrints','midpoint','names','plans','prints','roomBrief']);
      assert(!/guides|court-[af]|\b1467\b|\b3003\b|recipe/i.test(JSON.stringify(session.questions)));
      assert.deepEqual((await courts('/start',session.token,{})).questions,session.questions);
    }
    const arms=sessions.map(s=>treatment(s.questions));
    assert.deepEqual(['hidden','visible'].map(arm=>arms.filter(a=>a===arm).length).sort(),[2,3]);
    assert.equal((await old('',sessions[0].token)).status,401);
    assert.equal((await courts('/start','',{})).status,409);
    const saved=await courts('/submit',sessions[0].token,courtAnswers(sessions[0].questions));
    assert.equal(saved.completed,1);assert(!('report' in saved));
    assert.equal((await courts('/submit',sessions[0].token,{})).completed,1);
    // A dropout can be replaced without teaching the returning person the other treatment.
    now+=31*60*1000;
    const fresh=await courts('/start','',{});
    assert.equal(fresh.status,200);
    const displaced=(await Promise.all(sessions.slice(1).map(async s=>({s,reply:await courts('/start',s.token,{})})))).find(x=>x.reply.status===409).s;
    assert.equal(treatment(fresh.questions),treatment(displaced.questions));
    assert.equal((await courts('/submit',displaced.token,courtAnswers(displaced.questions))).status,409);
    const final=[...sessions.slice(1).filter(s=>s!==displaced),fresh];
    await Promise.all(final.map(s=>courts('/submit',s.token,courtAnswers(s.questions))));
    const result=await courts();
    assert.equal(result.closed,true);assert.equal(result.completed,5);
    assert.equal(result.report.roomMatches,5);
    assert.deepEqual(result.report.conditions.map(c=>c.readers).sort(),[2,3]);
    assert(result.report.conditions.every(c=>c.matches===c.readers));
    assert.equal(result.report.makerMatches,20);
    assert.equal(result.report.answers.length,5);
    assert.equal((await old()).completed,0);
    assert.equal((await old('/submit',v1.token,answers(v1.questions))).completed,1);
    assert.equal((await courts()).completed,5);
  });
}

test('the court study uses distinct neutral plans and both views of each frozen recipe',async()=>{
  assert.deepEqual(courtMaterials.rooms.map(r=>r.editionId),[3003,1467]);
  assert.equal(new Set(courtMaterials.rooms.map(r=>r.form)).size,2);
  const paths=courtMaterials.rooms.flatMap(r=>[r.plan,r.visible,r.hidden]);
  assert.equal(new Set(paths).size,6);
  for(const pathname of paths){
    const file=await readFile(new URL('../web'+pathname,import.meta.url));
    assert.equal('/study-'+createHash('sha256').update(file).digest('hex').slice(0,20)+'.webp',pathname);
    assert.equal(file.subarray(8,12).toString(),'WEBP');
  }
  const {originalRound}=await import('../web/original-game-v2.mjs');
  const {renderRecipe,renderStudyPrint,decodeRecipe,encodeRecipe}=await import('../web/original-press-v2.mjs');
  const {brief,rule,seed,motif}=courtMaterials;
  for(const r of courtMaterials.rooms){
    const round=originalRound({brief,rule,seed,motif,editionIds:[1,2,r.editionId,4]});
    assert.equal(round.entries.find(e=>e.editionId===r.editionId).recipe,r.recipe);
    const page=decodeRecipe(r.recipe);
    const layers=page.layers.filter(l=>l.kind!=='cut'||l.asset<13||l.asset>16);
    assert(layers.length<page.layers.length);
    assert.equal(renderStudyPrint(r.recipe,{guides:true}),renderRecipe(r.recipe));
    assert.equal(renderStudyPrint(r.recipe,{guides:false}),renderRecipe(encodeRecipe({...page,layers})));
  }
});
