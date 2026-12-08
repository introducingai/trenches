import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createPQ03Match} from './match.mjs';
import {createPQ03Engine} from './engine.mjs';
import {buildPQ03Match} from './match-pack.mjs';
import {pqCrypto} from '../pq01/host/crypto/vendor.mjs';
import {readFile} from 'node:fs/promises';

const engine=createPQ03Engine(pqCrypto);
const {cases}=JSON.parse(await readFile(new URL('corpus/vectors.json',import.meta.url)));
const address='0x'+'22'.repeat(20),testCode='0x6055',refCode='0x6000';
const hash=value=>createHash('sha256').update(value).digest('hex');
const runtimeSha256=hash(Buffer.from(testCode.slice(2),'hex')),sourceCommit='1a'.repeat(20);
const entry={address,runtimeSha256,sourceCommit,sourceRepository:'https://github.com/research/solver'};
const refAddress='0x'+'33'.repeat(20),sourceRepository='https://github.com/research/solver';
const reference={name:'Studio reference',role:'baseline',address:refAddress,runtimeSha256:hash(Buffer.from('6000','hex')),sourceCommit,sourceRepository};
const studio=[reference,{name:'Studio optimized',role:'contender',...entry}];
const zkAddress='0x'+'55'.repeat(20);
const priorEntry={address:zkAddress,runtimeSha256:hash(Buffer.from('6056','hex')),keyMode:'prepared',
  sourceRepository:'https://github.com/ZKNoxHQ/ETHDILITHIUM',sourceCommit:'ac'.repeat(20)};
const component='0x'+'fe'.repeat(20);
const priorArt={name:'ZKNox ML-DSA-65',role:'prior-art',author:'ZKNox',...priorEntry,
  dependencies:[{address:component,runtimeSha256:hash(Buffer.from('6060','hex'))}]};
const {rules}=await buildPQ03Match({studio,priorArt});
const refEntry={address:refAddress,runtimeSha256:reference.runtimeSha256,sourceCommit,sourceRepository};
function setup(previous=null) {
  let bytes=null,etag=null,draws=0,meterMode='normal',time='2026-12-09T12:00:00.000Z',blockHash='0x'+'ad'.repeat(32),lost=false;
  const bucket={async get(k){if(k.includes(rules.previous.campaign))return previous?{json:async()=>previous}:null;return bytes===null?null:{etag,json:async()=>JSON.parse(bytes)};},
    async put(k,v,{onlyIf}){if(lost){lost=false;return null;}
      if(onlyIf instanceof Headers?etag!==null:onlyIf.etagMatches!==etag)return null;
      etag=hash(v);bytes=v;return {etag};}};
  const r=rules;
  const history=[];
  async function rpc(name,params){
    if(name==='eth_chainId')return '0xb626';
    if(name==='eth_getBlockByNumber')return {number:'0x201',hash:blockHash};
    if(name==='eth_getCode')return params[0]===r.baseline.address?refCode:params[0]===address?testCode:params[0]===zkAddress?'0x6056':params[0]===component&&meterMode!=='missing'?'0x6060':'0x';
    throw Error('unexpected RPC');
  }
  const meter=()=>({async measureCase({address:target,case:vector}){
    history.push([target,vector.id]);
    if(meterMode==='timeout')throw Error('temporary RPC outage');
    if(meterMode==='revert')throw Object.assign(Error('target failed'),{code:'PQ03_TARGET_FAILURE'});
    return {valid:meterMode==='bad'?!vector.expected:vector.expected,verificationGas:target===r.baseline.address?85001:target===zkAddress?81000:85000,
      setupGas:0,innerGas:14900,keySha256:hash(Buffer.from(vector.pk,'hex'))};
  }});
  const h=createPQ03Match({rules:r,cases,engine,createMeter:meter},{rpc,now:()=>time,entropy:()=>{draws++;return 'c5'.repeat(32);}});
  const call=(suffix='',method='GET',body)=>h(new Request('https://test/api/proof/pq03'+suffix,{
    method,...(body?{headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})}),{BUCKET:bucket});
  return {call,history,get draws(){return draws;},loseNext:()=>{lost=true;},after:()=>{time=rules.earliestFreezeAt;},
    changeBlock:()=>{blockHash='0x'+'ae'.repeat(32);},mode:m=>{meterMode=m;}};
}
async function prepare(t){
  t.after();
  assert.equal((await t.call('/entries','POST',refEntry)).status,201);
  assert.equal((await t.call('/entries','POST',entry)).status,201);
  assert.equal((await t.call('/entries','POST',priorEntry)).status,201);
  assert.equal((await t.call('/freeze','POST')).status,201);
  assert.equal((await t.call('/draw','POST')).status,201);
}
test('registration pins deployed code and rejects malformed or conflicting entries',async()=>{
  const t=setup();
  assert.equal((await t.call()).status,200);
  assert.equal((await t.call('/entries','POST',{...entry,runtimeSha256:'0a'.repeat(32)})).status,409);
  assert.equal((await t.call('/entries','POST',{...entry,sourceCommit:'main'})).status,400);
  assert.equal((await t.call('/entries','POST',{...entry,sourceRepository:'javascript:alert(0)'})).status,400);
  assert.equal((await t.call('/entries','POST',entry)).status,201);
  assert.equal((await t.call('/entries','POST',entry)).status,200);
  assert.equal((await t.call('/entries','POST',{...entry,sourceCommit:'5a'.repeat(20)})).status,409);
  let s=await (await t.call()).json();assert.equal(s.entries.length,1);assert.equal(s.entries[0].runtimeSha256,runtimeSha256);
});
test('freeze precedes entropy; failed writes never expose a usable draw; committed operations are idempotent',async()=>{
  const t=setup();
  assert.equal((await t.call('/held-out.json')).status,409);
  assert.equal((await t.call('/draw','POST')).status,409);assert.equal(t.draws,0);
  assert.equal((await t.call('/freeze','POST')).status,409);
  t.after();assert.equal((await t.call('/freeze','POST')).status,409);
  await t.call('/entries','POST',entry);await t.call('/entries','POST',refEntry);
  assert.equal((await t.call('/freeze','POST')).status,409);await t.call('/entries','POST',priorEntry);
  t.mode('missing');assert.equal((await t.call('/freeze','POST')).status,409);t.mode('normal');t.loseNext();
  assert.equal((await t.call('/freeze','POST')).status,409);
  assert.equal((await t.call('/draw','POST')).status,409);assert.equal(t.draws,0);
  const f=await (await t.call('/freeze','POST')).json();
  const {sha256,...body}=f.freeze;
  assert.equal(sha256,hash(JSON.stringify(body)));
  assert.equal((await t.call('/entries','POST',entry)).status,409);
  t.loseNext();assert.equal((await t.call('/draw','POST')).status,409);
  assert.equal((await t.call('/held-out.json')).status,409);
  assert.equal((await t.call('/draw','POST')).status,201);
  assert.equal((await t.call('/draw','POST')).status,200);assert.equal(t.draws,2);
  const held=await (await t.call('/held-out.json')).json();assert.equal(held.freezeSha256,sha256);
  assert.deepEqual(held.cases.map(c=>c.expected),[true,false,true,false,true,false]);
  assert.equal(new Set(held.cases.map(c=>c.pk)).size,3);
  for(const c of held.cases)assert.equal(pqCrypto.verify(Buffer.from(c.signature,'hex'),Buffer.from(c.message,'hex'),Buffer.from(c.pk,'hex')),c.expected);
});
test('scores all 27 correctness cases; nine charged signature calls; immutable receipt matches its hash',async()=>{
  const t=setup();await prepare(t);t.mode('timeout');
  assert.equal((await t.call('/score/'+address,'POST')).status,503);
  assert.deepEqual((await(await t.call()).json()).scores,{});
  t.mode('normal');for(let i=0;i<27;i++)assert.equal((await t.call('/score/'+address,'POST')).status,201);
  const s=await(await t.call()).json();
  assert.equal(s.state,'drawn');assert.equal(s.scores[address].state,'qualified');assert.equal(s.scores[address].checked,27);
  assert.equal(s.scores[address].adjustedGasPerVerification,85000);assert.equal(s.scores[address].improves,null);assert.equal(s.prizeBar.state,'pending');
  assert.equal(t.history.filter(([a])=>a===rules.baseline.address).length,0);
  const p=s.scores[address].receipt.split('/pq03')[1],result=await t.call(p);const bytes=await result.text();
  assert.equal(result.status,200);assert.equal(s.receipts[0].sha256,hash(bytes));assert.equal(s.receipts[0].receiptUrl,s.scores[address].receipt);
  const receipt=JSON.parse(bytes);assert.equal(receipt.rows.length,27);assert.equal(receipt.scoredValidSignatures,3);assert.equal(receipt.measuredValidSignatures,9);
  assert.equal(receipt.gasBySet.heldOut.denominator,48);
  assert.equal(receipt.gasBySet.heldOut.meanSetupGas,0);
  assert.equal(receipt.gasBySet.captionist.verificationGas,6*85000);
  assert.equal(receipt.gasBySet.combined.verificationGas,9*85000);
  for(let i=0;i<27;i++)await t.call('/score/'+refAddress,'POST');
  for(let i=0;i<27;i++)await t.call('/score/'+zkAddress,'POST');
  const final=await (await t.call()).json();assert.equal(final.state,'complete');
  assert.deepEqual(final.prizeBar.leaders,[zkAddress]);assert.equal(final.prizeBar.adjustedGasPerVerification,81000);
  assert.equal(final.scores[address].improves,false);assert.equal(final.scores[zkAddress].eligibility.state,'ineligible-comparator');
  assert.deepEqual(final.standings.map(s=>s.rank),[1,2,3]);assert.equal(final.rosterScope,'studio-only');
  assert.equal((await t.call('/score/'+address,'POST')).status,200);
});
test('reorganization halts scoring; wrong verdict or reverted negative fails eligibility without a gas score',async()=>{
  const t=setup();await prepare(t);t.changeBlock();
  assert.equal((await t.call('/score/'+address,'POST')).status,409);assert.deepEqual((await(await t.call()).json()).scores,{});
  for(const failure of ['bad','revert']){
    const bad=setup();await prepare(bad);bad.mode(failure);
    const s=await (await bad.call('/score/'+address,'POST')).json();
    assert.equal(s.scores[address].state,'failed');assert.equal(s.scores[address].adjustedGasPerVerification,null);assert.equal(s.scores[address].improves,null);
    assert.equal(s.scores[address].checked,1);
  }
});

test('a setup-heavy solver pays a measured per-key charge even when verification alone is cheaper',()=>{
  const rows=Array.from({length:27},(_,index)=>{
    if(index<18)return {source:'nist-acvp'};
    const source=index<24?'captionist':'held-out';
    return {source,expected:true,candidate:{valid:true,verificationGas:91000,setupGas:160004,keySha256:String(index)}};
  });
  const score=engine.summarize(rows).heldOut;
  assert.equal(score.numerator,3*(16*91000+160004));
  assert.equal(score.denominator,48);assert.equal(score.adjustedGasPerVerification,101000.25);
  assert(score.numerator>3*16*100500);
});

test('carry actual v2 enrollments into v3 with their original chain evidence only',async()=>{
  const observed={number:'0x111',hash:'0x'+'ee'.repeat(32)};
  const enrolledAt='2026-12-05T15:01:02.000Z';
  const old=rules.comparators.slice(0,2).map(({author,prizeEligible,verifierSources,...entry})=>({...entry,enrolledAt,enrollmentBlock:observed}));
  const previous={state:'open',rulesSha256:rules.previous.rulesSha256,scores:{},entries:old};
  const t=setup(previous);
  const migrated=await (await t.call()).json();
  assert.equal(migrated.entries.length,2);assert.equal(migrated.entries[0].enrolledAt,enrolledAt);
  assert.deepEqual(migrated.entries[1].enrollmentBlock,observed);
  assert.deepEqual(migrated.entries[0].verifierSources,rules.comparators[0].verifierSources);
  assert.equal((await t.call('/entries','POST',priorEntry)).status,201);
  const board=await (await t.call()).json();assert.equal(board.entries.length,3);
  const zk=board.entries.find(e=>e.role==='prior-art');
  assert.equal(zk.author,'ZKNox');assert.equal(zk.operator,'The Trenches studio');assert.equal(zk.prizeEligible,false);
  assert.equal((await setup({...previous,entries:[{...old[0],runtimeSha256:'99'.repeat(32)}]}).call()).status,409);
});

test('derivatives need credit and strictly lower exact gas against every qualified upstream',()=>{
  const claimed={author:'Acme',license:'MIT',sourceRepository,sourceCommit,changes:'Improved transform',comparatorAddress:address};
  const candidate={role:'entrant',address:'0x'+'88'.repeat(20),upstreams:[claimed]};
  const scores={[address]:{state:'qualified',numerator:4800001},[zkAddress]:{state:'qualified',numerator:4800040},
    [refAddress]:{state:'qualified',numerator:4800050},[candidate.address]:{state:'qualified',numerator:4800001}};
  const bar=engine.prizeBar(rules.comparators,scores);
  assert.equal(bar.numerator,4800001);assert.equal(bar.denominator,48);
  const classify=(entries=rules.comparators)=>engine.eligibility(candidate,entries,scores,bar).state;
  assert.equal(classify(),'did-not-beat-bar');
  scores[candidate.address].numerator--;
  assert.equal(classify(),'pending-source-review');
  const other={address:'0x'+'77'.repeat(20),sourceRepository,sourceCommit};
  candidate.upstreams.push({...claimed,comparatorAddress:other.address});
  assert.equal(classify(),'upstream-unconfirmed');
  scores[other.address]={state:'qualified',numerator:scores[candidate.address].numerator};
  assert.equal(classify([...rules.comparators,other]),'did-not-beat-upstream');
  candidate.upstreams[1].sourceCommit='01'.repeat(20);
  assert.equal(classify([...rules.comparators,other]),'upstream-unconfirmed');
  scores[address].state='failed';assert.equal(engine.prizeBar(rules.comparators,scores).state,'blocked');
});

test('unmeasured upstream can be disclosed; absent attribution fields are refused',async()=>{
  const t=setup(),derivative={...entry,address:'0x'+'ee'.repeat(20),runtimeSha256:'ff'.repeat(32)};
  const upstream={author:'Example',license:'MIT',sourceRepository,sourceCommit,changes:'Improved the transform'};
  const post=u=>t.call('/entries','POST',{...derivative,upstreams:[u]});
  assert.equal((await post({...upstream,license:''})).status,400);
  assert.equal((await post({...upstream,comparatorAddress:derivative.address})).status,400);
  assert.equal((await post(upstream)).status,422);
});
