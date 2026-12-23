import assert from 'node:assert/strict';
import test from 'node:test';
import {generateKeyPairSync,sign} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createPolicy} from './pq65-policy.mjs';
import {buildKyunHandlerExpression} from './pack.mjs';
import {client,replayPhotos} from './pq65-client.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url)),policy=createPolicy();
const inventory=JSON.parse(await readFile(new URL('../kyun-archive.json',import.meta.url)));
const initialize=Function('return '+await buildKyunHandlerExpression(root))();
const keys=algorithm=>generateKeyPairSync(algorithm);
const spki=pair=>pair.publicKey.export({format:'der',type:'spki'}).toString('base64');
const signed=(pair,message)=>sign(null,Buffer.from(message),pair.privateKey).toString('base64');
const pqHash='12'.repeat(32),scheduleHash='bc'.repeat(32);
function setup() {
  const old=keys('ed25519'),newKey=keys('ml-dsa-65'),slots=new Map(),prefix='/api/proof/pq01/kyun';
  const bucket={
    async get(slot){const data=slots.get(slot);return data ? {json:async()=>JSON.parse(data),text:async()=>data} : null;},
    async put(slot,data,options){assert.equal(options.onlyIf.get('If-None-Match'),'*');if(slots.has(slot)) return null;slots.set(slot,data);return {};}
  };
  const heat=async()=>Response.json({state:'complete',latest:{receiptSha256:pqHash}});
  const fleet=async()=>Response.json({runs:[{receiptSha256:scheduleHash}]});
  const handle=initialize(heat,spki(old),fleet);
  const transport=(url,options)=>handle(new Request(url,options),{BUCKET:bucket});
  const get=async path=>(await transport(policy.origin+path)).json();
  const post=(path,data)=>transport(policy.origin+path,{method:'POST',body:JSON.stringify(data)});
  const operate=(...args)=>client(args,{transport,predecessor:spki(old),inventory});
  return {old,newKey,slots,prefix,transport,get,post,operate};
}
test('Worker expression enforces both migration signatures, pins exactly one key, preserves old receipts and rejects old writes',async()=>{
  const {old,newKey,slots,prefix,transport,get,post,operate}=setup();
  const oldFp=await policy.sha(policy.oldKey(spki(old)));
  const newFp=await policy.sha(policy.decode(spki(newKey),1974));
  const message=policy.migration(oldFp,newFp);
  const legacy={message:'historical bytes',signature:'original'};
  slots.set('strata.pq01.kyun.isolated/v1/'+oldFp+'/'+pqHash,JSON.stringify(legacy));
  const archived=await get(prefix+'/isolated');
  assert.equal(archived.algorithm,'Ed25519'); assert.equal(archived.independentOperator,false);
  assert.equal(archived.historical,true); assert.deepEqual(archived.attestation,legacy);
  for(const suffix of ['', '/isolated','/legacy']) assert.equal((await post(prefix+suffix,{})).status,405);
  assert.equal(await operate('enrolled',spki(newKey)),'no');
  assert.equal((await post(policy.base+'/attest',{})).status,409);
  const body={publisherSpki:spki(newKey),predecessorSignature:signed(old,message),successorSignature:signed(newKey,message)};
  const submit=data=>post(policy.base+'/migrate',data);
  assert.equal((await submit({...body,message})).status,400);
  assert.equal((await submit({...body,publisherSpki:spki(old)})).status,400);
  assert.equal((await submit({...body,predecessorSignature:signed(keys('ed25519'),message)})).status,401);
  assert.equal((await submit({...body,successorSignature:signed(keys('ml-dsa-65'),message)})).status,401);
  for(const changed of [message+'\n',message.replace('kyun','another-machine'),message.replace('strata-studio','outside')])
    assert.equal((await submit({...body,predecessorSignature:signed(old,changed),successorSignature:signed(newKey,changed)})).status,401);
  assert.equal((await transport(policy.origin+policy.base+'/migrate',{method:'POST',body:' '.repeat(14500)})).status,400);
  const results=await Promise.all([submit(body),submit({...body,successorSignature:signed(newKey,message)})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,201]);
  const record=(await (results[0]).json()).migration;
  assert.deepEqual((await (results[1]).json()).migration,record);
  assert.equal(await operate('enrolled',spki(newKey)),'yes');
  assert.equal(await operate('migrate',spki(newKey),body.predecessorSignature,body.successorSignature),'Enrolled ML-DSA-65 publisher '+newFp);
  const other=keys('ml-dsa-65');
  const reassignment=policy.migration(oldFp,await policy.sha(policy.decode(spki(other),1974)));
  assert.equal((await submit({publisherSpki:spki(other),predecessorSignature:signed(old,reassignment),successorSignature:signed(other,reassignment)})).status,409);
  assert.deepEqual((await get(prefix+'/isolated')).attestation,legacy);
});
test('client/Worker independently enforce typed receipt data, correct key, bytes, problem and signer ordinal',async()=>{
  const {old,newKey,post,get,operate}=setup(),pub=spki(newKey);
  const fp=await policy.sha(policy.decode(pub,1974)),oldFp=await policy.sha(policy.oldKey(spki(old)));
  const rotate=policy.migration(oldFp,fp); await operate('migrate',pub,signed(old,rotate),signed(newKey,rotate));
  const cases=[['PQ-01',pqHash],['B-01',scheduleHash],['A-01',policy.photoHash],['ARCHIVE-01',policy.photoHash]];
  const submit=body=>post(policy.base+'/attest',body);
  for(const [problem,hash] of cases) {
    const correct=policy.receipt(fp,problem,hash);
    const body={problem,receiptSha256:hash,signature:signed(newKey,correct)};
    assert.equal((await submit({...body,signature:signed(keys('ml-dsa-65'),correct)})).status,401);
    assert.equal((await submit({...body,message:correct})).status,400);
    assert.equal((await submit({...body,problem:'UNKNOWN'})).status,409);
    assert.equal((await submit({...body,receiptSha256:'ab'.repeat(32)})).status,409);
    assert.equal((await submit({...body,signature:signed(old,correct)})).status,400);
    for(const bad of [correct+'\n',correct.replace('kyun','outside'),correct.replace(fp,'a'.repeat(64)),correct.replace(policy.verbs[problem],'signed'),correct.replace(hash,'e'.repeat(64))])
      assert.equal((await submit({...body,signature:signed(newKey,bad)})).status,401);
    if(problem==='A-01') assert.equal((await submit({...body,problem:'ARCHIVE-01'})).status,401);
    assert.equal((await submit(body)).status,201);
    assert.equal(await operate('attest',pub,problem,hash,signed(newKey,correct)),'Verified '+problem+' '+policy.origin+policy.receiptPath(problem,hash));
    const item=await get(policy.receiptPath(problem,hash)); assert.equal(item.signature,body.signature);
    assert.equal(item.operatorId,'strata-studio'); assert.equal(item.independentOperator,false);
    assert.equal(item.algorithm,'ML-DSA-65'); assert.equal(item.message,correct);
  }
  const todo=(await operate('list',pub)).split('\n');
  assert.equal(todo.length,inventory.length-1);
  assert.ok(todo.every(item=>item.startsWith('ARCHIVE-01 ')));
});
test('photo replay reconstructs the released nine packets and compares bytes with the frozen evidence',async()=>{
  const bytes=await readFile(new URL('../../matches/first/result.json',import.meta.url));
  assert.equal(await replayPhotos(bytes),9);
  await assert.rejects(replayPhotos(Buffer.concat([bytes,Buffer.from(' ')])));
});
