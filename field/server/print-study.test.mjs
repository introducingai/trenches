import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {localStudy, d1Study, studyRequest} from './print-study.mjs';
import {materials} from './study-materials.mjs';

const path='/api/print-study';
function client(store){
  return async (action='',token='',body=null,overrides={})=>{
    const headers={...(token?{authorization:'Bearer '+token}:{}),...(body===null?{}:{'content-type':'application/json'}),...overrides};
    const request=new Request('http://study.test'+path+action,{
      method:body===null?'GET':'POST',headers,...(body===null?{}:{body:JSON.stringify(body)})
    });
    const res=await studyRequest(request,store);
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
