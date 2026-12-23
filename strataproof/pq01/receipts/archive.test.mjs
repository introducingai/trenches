import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {mkdtemp,writeFile,copyFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {promisify} from 'node:util';
import test from 'node:test';
import {pqCrypto} from '../host/crypto/vendor.mjs';
import {receiptPolicy} from './policy.mjs';
import {withReceiptArchive} from './runtime.mjs';

const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const src='/proof/matches/replay.json',base='/api/proof/receipts';
const fixture=JSON.stringify({match:'A-01',result:'fixed'});
const digest=hash(fixture);
const pins=[{path:src,sha256:digest}];
const seed=Uint8Array.from({length:32},(_,i)=>i);
const keys=pqCrypto.keygen(seed);
const fp=hash(keys.publicKey);
const issuer={operator:'The Trenches studio',role:'hosted evidence archivist',publicKeySha256:fp,
  publicKeyBase64:Buffer.from(keys.publicKey).toString('base64')};
keys.secretKey.fill(0);
const request=(path,method='GET')=>new Request('https://strata.test'+path,{method});

function fixtureWorker(entries={}) {
  const storage=new Map();
  const BUCKET={
    get:async key=>storage.has(key)?{
      json:async()=>JSON.parse(storage.get(key)),text:async()=>storage.get(key),
      arrayBuffer:async()=>new TextEncoder().encode(storage.get(key)).buffer}:null,
    put:async (key,data,opts)=>{
      if(opts?.onlyIf?.etagDoesNotMatch==='*' &&storage.has(key))return null;
      storage.set(key,data);return {etag:'fixture'};
    },
    list:async ({prefix})=>({truncated:false,objects:[...storage.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))})
  };
  const app=withReceiptArchive({fetch:async req=>{
    const route=new URL(req.url).pathname;
    if(route===src)return new Response(fixture,{headers:{'content-type':'application/json'}});
    if(Object.hasOwn(entries,route))return Response.json(typeof entries[route]==='function'?entries[route](req):entries[route]);
    return Response.json({error:'missing'},{status:404});
  }},pqCrypto,issuer,pins,receiptPolicy);
  return {call:(path,method,seedValue=Buffer.from(seed).toString('hex'))=>app.fetch(request(path,method),{BUCKET,STRATA_RECEIPT_SEED:seedValue},{})};
}

test('only registered exact paths and their fixed per-problem messages are signable',()=>{
  const rules=receiptPolicy(pins);
  assert.equal(rules.message('A-01',src,digest,fp),'STRATA/A-01/HOSTED-EVIDENCE/1\nissuer-sha256='+fp+'\nsource='+src+'\nsha256='+digest+'\n');
  for(const source of [src+'\n',src+'?x',src+'#hash',src+'/..',src.replace('replay','%72eplay'),
    '/proof/matches/result.json','/api/proof/round-1/check','/api/proof/future/receipts/'+digest+'.json']){
    assert.equal(rules.family(source),null,source);
    assert.throws(()=>rules.message('A-01',source,digest,fp));
  }
  for(const args of [['PQ-01',src,digest,fp],['A-01',src,'f'.repeat(64),fp],['A-01',src,digest,fp.toUpperCase()]]){
    assert.throws(()=>rules.message(...args));
  }
});

test('live envelope opens with independent Node OpenSSL and binds bytes, problem, path, exact fields and trust anchor',async t=>{
  const {call}=fixtureWorker();
  const url=base+'/seal'+src;
  assert.equal((await call(url,'POST')).status,405);
  assert.equal((await call(url+'?leg=1')).status,400);
  assert.equal((await call(base+'/seal/proof/matches/unregistered.json')).status,404);
  assert.equal((await call(url,'GET','')).status,503);
  const seal=await(await call(url)).json();
  assert.deepEqual(await(await call(url,'GET','')).json(),seal);
  assert.equal(seal.sha256,digest);
  assert.equal(seal.issuerSha256,fp);
  assert.equal(seal.signatureBase64.length,4412);
  const dir=await mkdtemp(join(tmpdir(),'strata-receipt-test-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  for(const name of ['policy.mjs','verify.mjs']) await copyFile(new URL(name,import.meta.url),join(dir,name));
  const names={bytes:join(dir,'bytes'),seal:join(dir,'seal.json')};
  await Promise.all([writeFile(join(dir,'issuer.json'),JSON.stringify(issuer)),writeFile(join(dir,'pins.json'),JSON.stringify(pins)),
    writeFile(names.seal,JSON.stringify(seal)),writeFile(names.bytes,fixture)]);
  const check=(anchor=fp)=>promisify(execFile)(process.execPath,[join(dir,'verify.mjs'),names.seal,names.bytes,anchor]);
  assert.match((await check()).stdout,/Verified A-01/);
  await assert.rejects(()=>check('a'.repeat(64)));
  await writeFile(names.bytes,fixture+'\n');await assert.rejects(check);
  await writeFile(names.bytes,fixture);
  for(const changes of [{problem:'B-01'},{bytesUrl:'/elsewhere'},{source:'/elsewhere'},{unrecognized:true},
    {signatureBase64:seal.signatureBase64.slice(4)+'AAAA'},{suite:'Ed25519'}]){
    await writeFile(names.seal,JSON.stringify({...seal,...changes}));await assert.rejects(check);
  }
});

test('the index captures completed studio histories and predictor reference supplied by underlying workers',async()=>{
  const current='12345678-1234-4abc-8def-123456789012';
  const past='23456789-2345-4bcd-9efa-234567890123';
  const example={programSha256:digest,readerSha256:fp,holdout:{bundleSha256:digest}};
  const score={id:digest,candidate:{program:['left']},score:example,contributor:'Published reference',reference:true};
  const run=(id,status)=>({runId:id,status,source:'hosted-workers',events:[],result:{bestBytes:4}});
  const entries={
    '/api/proof/pq01':{latest:null},'/api/proof/fleet':{runs:[]},
    '/api/proof/round-0/replay':run('replay','replay'),
    '/api/proof/round-0':{...run(current,'complete'),recent:[{runId:past,status:'complete'}]},
    ['/api/proof/round-0/history/'+past]:run(past,'complete'),
    '/api/proof/round-1/work':{baseline:{score:1},starter:{score:2,corpusSha256:digest},reference:{score:3}},
    '/api/proof/round-1/leaderboard':{entries:[]},'/api/proof/round-1/pareto':{entries:[],anchors:[{name:'Published byte minimum',receipt:{entrySha256:digest}}]},
    '/api/proof/round-1/predictors':{entries:[],work:{id:'predictor-1',referenceCorpus:digest,example:score.candidate,exampleReceipt:example},best:score},
    '/api/proof/round-2/records':{entries:[]}
  };
  const {call}=fixtureWorker(entries);
  const index=await(await call(base)).json();
  const listed=index.receipts.map(x=>x.source);
  const required=['/records/round-0/replay','/records/round-0/'+current,'/records/round-0/'+past,'/records/predictor-1/reference','/records/round-1/minimum'];
  assert.deepEqual(required.filter(path=>!listed.includes(path)),[]);
  for(const path of required){
    assert.equal((await call(base+'/bytes'+path)).status,200);
    assert.equal((await(await call(base+'/seal'+path)).json()).issuerSha256,fp);
  }
});


test('starting a fresh run preserves the prior final result before its six-run window expires, without reading the archive index',async()=>{
  const id='12345678-1234-4abc-8def-123456789abc';
  const path='/records/round-0/'+id;
  for(const raced of [false,true]) {
    const calls=[];
    const complete={runId:id,status:'complete',source:'hosted-workers',result:{score:3},events:[]};
    const entries={
      '/api/proof/round-0':()=>{calls.push('head');return raced?{...complete,status:'running',result:null}:complete;},
      '/api/proof/round-0/start':()=>{calls.push('start');return {status:'running',recent:[{runId:id,status:'complete'}]};},
      ['/api/proof/round-0/history/'+id]:()=>{calls.push('history');return complete;}
    };
    const {call}=fixtureWorker(entries);
    assert.equal((await call('/api/proof/round-0/start','POST')).status,200);
    assert.deepEqual(calls,raced?['head','start','history']:['head','start']);
    const archived=await(await call(base+'/bytes'+path)).json();
    assert.equal(archived.runId,id);
    assert.equal(archived.status,'complete');
    assert.deepEqual(archived.result,{score:3});
    assert.equal((await(await call(base+'/seal'+path)).json()).issuerSha256,fp);
  }
});
