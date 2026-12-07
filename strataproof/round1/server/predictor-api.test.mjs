import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {createPredictorDesk} from './predictor-api.mjs';

const hash=x=>createHash('sha256').update(x).digest('hex');
const digest=p=>hash(JSON.stringify({program:p}));
const receipt=(p,x,y)=>({programSha256:digest(p),readerSha256:hash('reader'),
  training:{bytes:x,baselineBytes:100,bundleSha256:hash('training'),exactClips:3},
  holdout:{bytes:y,baselineBytes:60,bundleSha256:hash('holdout'),exactClips:1}});
const example=['left','frame','xor'];
const spec={schema:'predictor/1',referenceCorpus:hash('corpus'),tokens:{frame:0,left:1,xor:2,up:3},baseline:{program:['frame']},
  example:{program:example},exampleReceipt:receipt(example,90,59)};
function app(){
  let seq=0,callCount=0,clock=10000000;const state=new Map();
  const bucket={async get(k){const i=state.get(k);return i&&{etag:i.etag,json:async()=>JSON.parse(i.text)};},
    async put(k,text,{onlyIf}){const old=state.get(k);
      if((onlyIf.etagDoesNotMatch==='*'&&old)||(onlyIf.etagMatches&&onlyIf.etagMatches!==old?.etag))return null;
      const etag=String(++seq);state.set(k,{etag,text});return {etag};}};
  const handler=createPredictorDesk({work:spec,clock:()=>clock,judge:async({program})=>{
    callCount++;const k=program.join(' ');const known={'frame':[100,60],'left':[80,60],'up':[75,61],'left frame xor':[90,59]};
    if(!Object.hasOwn(known,k))throw Error('Postfix stack underflow.');
    return receipt(program,...known[k]);}});
  const url='https://test.example/api/proof/round-1/predictors';
  const get=(path='')=>handler(new Request(url+path),{BUCKET:bucket});
  const post=(body,submit=false,headers={})=>handler(new Request(url+(submit?'/submit':''),{
    method:'POST',body:typeof body==='string'?body:JSON.stringify(body),headers:{'content-type':'application/json',...headers}}),{BUCKET:bucket});
  const send=(program,contributor='First')=>post({candidate:{program},contributor,publish:true},true);
  return {get,post,send,count:()=>callCount,advance:()=>clock+=600001};
}
test('lists reference and stronger neutral-holdout programs and replays an opted-in entry by digest',async()=>{
  const a=app();const before=await(await a.get()).json();assert.equal(before.best.reference,true);assert.equal(before.entries.length,0);
  const pre=await(await a.post({candidate:{program:['left']}})).json();assert.equal(pre.eligible,true);assert.equal(pre.private,true);
  assert.equal((await a.get('/entries/'+digest(['left']))).status,404);
  const entry=await a.send(['left']);assert.equal(entry.status,201);
  const stored=await(await a.get('/entries/'+digest(['left']))).json();assert.deepEqual(stored.entry.candidate.program,['left']);
  const board=await(await a.get()).json();assert.equal(board.best.id,stored.entry.id);assert.equal(board.entries.length,1);
});
test('duplicate concurrent predictors cannot overwrite public credit; fixed public example is reserved',async()=>{
  const a=app();const [one,two]=await Promise.all([a.send(['left'],'Alpha'),a.send(['left'],'Beta')]);
  assert.deepEqual([one.status,two.status].sort(),[200,201]);
  const [x,y]=await Promise.all([one.json(),two.json()]);assert.equal(x.entry.contributor,y.entry.contributor);
  const reserved=await(await a.send(example)).json();assert.equal(reserved.accepted,false);assert.match(reserved.reason,/published/);
});
test('baseline, public-holdout regressions, invalid programs, unconsented and foreign posts cannot rank',async()=>{
  const a=app();for(const program of [['frame'],['up']]) {
    const result=await(await a.send(program)).json();assert.equal(result.verified,true);assert.equal(result.eligible,false);assert.equal(result.accepted,false);
  }
  assert.equal((await a.send(['not-a-token'])).status,422);assert.equal((await a.send(['xor'])).status,422);
  assert.equal((await a.send(Array(16).fill('frame'))).status,400);
  assert.equal((await a.post({candidate:{program:['left']},contributor:'Anon',publish:false},true)).status,400);
  assert.equal((await a.post({candidate:{program:['left']}},false,{origin:'https://other.example'})).status,403);
  assert.equal((await a.get()).status,200);assert.equal((await(await a.get()).json()).entries.length,0);
});
test('caps actual streams and charges invalid computational work before dispatch',async()=>{
  const a=app();assert.equal((await a.post(' '.repeat(16385))).status,413);
  for(let i=0;i<6;i++)assert.equal((await a.post({candidate:{program:['xor']}},false,{'cf-connecting-ip':'192.0.2.7'})).status,422);
  const refused=await a.post({candidate:{program:['frame']}},false,{'cf-connecting-ip':'192.0.2.7'});assert.equal(refused.status,429);assert.equal(a.count(),6);
  a.advance();assert.equal((await a.post({candidate:{program:['frame']}},false,{'cf-connecting-ip':'192.0.2.7'})).status,200);
});
