import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createPublicKey,verify} from 'node:crypto';
import {createPolicy} from './pq65-policy.mjs';
import {reproduce} from './reproduce.mjs';
import {replay as replaySchedule} from '../../matches/ops/replay.mjs';

const policy=createPolicy();
const projectRoot=fileURLToPath(new URL('../../',import.meta.url));
const pin=JSON.parse(await readFile(new URL('publisher.json',import.meta.url))).publisherSpki;
const archive=JSON.parse(await readFile(new URL('../kyun-archive.json',import.meta.url)));
const verified=(spki,message,signature,size)=>verify(null,Buffer.from(message),
  createPublicKey({key:Buffer.from(spki,'base64'),format:'der',type:'spki'}),policy.decode(signature,size));
const sameOperator=record=>record?.machine==='kyun' && record.operatorId==='strata-studio' && record.independentOperator===false &&
  record.algorithm==='ML-DSA-65';

export async function replayPhotos(published,root=projectRoot) {
  const dir=path.join(root,'matches/first');
  const read=name=>readFile(path.join(dir,name));
  const [release,manifestBytes,freeze,reader]=await Promise.all([read('result.json'),read('corpus/manifest.json'),read('freeze.json'),read('entries/reader.mjs')]);
  assert.equal(await policy.sha(release),policy.photoHash);
  assert.deepEqual(Buffer.from(published),release);
  const result=JSON.parse(release), manifest=JSON.parse(manifestBytes);
  assert.equal(await policy.sha(manifestBytes),result.corpusSha256);
  assert.equal(await policy.sha(freeze),result.freezeSha256);
  assert.equal(await policy.sha(reader),result.reader.sha256);
  assert.equal(reader.length,result.reader.bytes);
  const {decodeStill}=await import('../../matches/first/entries/reader.mjs');
  let count=0;
  for (const entry of result.entries) {
    assert.deepEqual(entry.assets.map(a=>a.id),manifest.assets.map(a=>a.id));
    let packetBytes=0;
    for (const [i,asset] of entry.assets.entries()) {
      const reference=manifest.assets[i];
      const [packet,original]=await Promise.all([read(asset.packet),read('corpus/'+reference.rgb)]);
      assert.equal(await policy.sha(packet),asset.packetSha256);
      assert.equal(packet.length,asset.packetBytes);
      packetBytes+=packet.length;
      const {width,height,rgb}=await decodeStill(packet);
      assert.equal(width,reference.width); assert.equal(height,reference.height);
      assert.equal(await policy.sha(original),reference.pixelSha256);
      assert.equal(asset.pixelSha256,reference.pixelSha256);
      assert.deepEqual(Buffer.from(rgb),original);
      count++;
    }
    assert.equal(packetBytes,entry.packetBytes);
    assert.equal(packetBytes+reader.length,entry.scoreBytes);
  }
  assert.equal(count,9);
  const best=Math.min(...result.entries.map(e=>e.scoreBytes));
  assert.deepEqual(result.entries.filter(e=>e.scoreBytes===best).map(e=>e.id),result.winnerIds);
  return count;
}

export async function client(args,{transport=fetch,predecessor=pin,inventory=archive}={}) {
  const [mode,publicSpki,arg1,arg2,signature]=args;
  const arity={enrolled:2,migrate:4,list:2,prepare:4,attest:5};
  assert.ok(Object.hasOwn(arity,mode) && args.length===arity[mode],'Invalid operation or arguments');
  policy.publicKey(publicSpki);
  const fingerprint=await policy.sha(policy.decode(publicSpki,1974));
  const previous=await policy.sha(policy.oldKey(predecessor));
  const api=policy.base;
  async function call(route,body) {
    const data=body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {};
    const res=await transport(policy.origin+route,{...data,redirect:'error',signal:AbortSignal.timeout(60000)});
    assert.ok(res.ok,route+' returned HTTP '+res.status);
    return res;
  }
  function migration(record) {
    const msg=policy.migration(previous,fingerprint);
    assert.ok(sameOperator(record) && record.schema==='strata.kyun.migration/2' && record.predecessorSpki===predecessor &&
      record.predecessorSha256===previous && record.publisherSpki===publicSpki && record.publisherSha256===fingerprint &&
      record.message===msg && verified(predecessor,msg,record.predecessorSignature,64) && verified(publicSpki,msg,record.successorSignature,3309),
      'Migration proof does not match both pinned identities');
  }
  function attestation(record,problem,hash) {
    const message=policy.receipt(fingerprint,problem,hash);
    assert.ok(sameOperator(record) && record.schema==='strata.kyun.attestation/2' && record.problem===problem &&
      record.receiptSha256===hash && record.publisherSpki===publicSpki && record.publisherSha256===fingerprint && record.message===message &&
      record.operation===policy.verbs[problem] && record.source===policy.source(problem,hash,inventory) &&
      verified(publicSpki,message,record.signature,3309),'Invalid attestation readback');
  }
  if (mode==='migrate') {
    const body={publisherSpki:publicSpki,predecessorSignature:arg1,successorSignature:arg2};
    const message=policy.migration(previous,fingerprint);
    assert.ok(verified(predecessor,message,arg1,64) && verified(publicSpki,message,arg2,3309),'Host migration proof failed');
    migration((await (await call(api+'/migrate',body)).json()).migration);
  }
  const status=await (await call(api)).json();
  assert.ok(status.schema==='strata.kyun.status/2' && sameOperator(status) && status.predecessorSpki===predecessor &&
    status.predecessorSha256===previous,'Unexpected fleet or predecessor');
  if (status.enrolledPublisher===null && status.migration===null) {
    assert.equal(mode,'enrolled','Migration has not completed');
    return 'no';
  }
  assert.equal(status.enrolledPublisher,fingerprint,'Another ML-DSA-65 identity is enrolled');
  migration(status.migration);
  if (mode==='enrolled') return 'yes';
  if (mode==='migrate') return 'Enrolled ML-DSA-65 publisher '+fingerprint;
  assert.ok(Array.isArray(status.jobs) && status.jobs.length<=500,'Invalid receipt index');
  if (mode==='list') {
    const todo=[],seen=new Set();
    for (const job of status.jobs) {
      const {problem,receiptSha256:hash}=job;
      assert.equal(job.source,policy.source(problem,hash,inventory));
      assert.equal(job.operation,policy.verbs[problem]);
      const id=problem+' '+hash;
      assert.ok(!seen.has(id),'Duplicate job'); seen.add(id);
      if (job.attestationUrl) {
        const url=policy.receiptPath(problem,hash); assert.equal(job.attestationUrl,url);
        attestation(await (await call(url)).json(),problem,hash);
      } else todo.push(id);
    }
    // A missing static artifact must never silently disappear from this release.
    assert.ok(seen.has('A-01 '+policy.photoHash));
    for (const entry of inventory) assert.ok(seen.has('ARCHIVE-01 '+entry.sha256));
    return todo.join('\n');
  }
  const problem=arg1,hash=arg2,source=policy.source(problem,hash,inventory);
  const job=status.jobs.find(x=>x.problem===problem && x.receiptSha256===hash);
  assert.ok(job && job.source===source && job.operation===policy.verbs[problem],'Receipt not registered');
  if (mode==='prepare') {
    const res=await call(source);
    if (problem==='PQ-01') {
      const r=await reproduce(await res.json(),hash);
      assert.ok(r.verified && r.receiptSha256===hash && r.regeneratedSignatures===r.actionCount+3);
    } else if (problem==='B-01') {
      const r=await replaySchedule(await res.json(),hash,projectRoot);
      assert.ok(r.verified && r.receiptSha256===hash);
    } else if (problem==='A-01') {
      await replayPhotos(await res.arrayBuffer());
    } else if (problem==='ARCHIVE-01') {
      assert.equal(await policy.sha(await res.arrayBuffer()),hash,'Published archive bytes differ from release inventory');
    } else throw Error('No replay implementation');
    return hash;
  }
  const message=policy.receipt(fingerprint,problem,hash);
  assert.ok(verified(publicSpki,message,signature,3309),'Host signature failed fixed problem message');
  const saved=await (await call(api+'/attest',{problem,receiptSha256:hash,signature})).json();
  attestation(saved.attestation,problem,hash);
  const url=policy.receiptPath(problem,hash);
  attestation(await (await call(url)).json(),problem,hash);
  return 'Verified '+problem+' '+policy.origin+url;
}

if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const result=await client(process.argv.slice(2));
  if(result) process.stdout.write(result+'\n');
}
