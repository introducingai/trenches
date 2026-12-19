import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { claimDigest, evidenceDigest, verifyBook } from './protocol.mjs';
import { issueKey, issueFixture, signRecord } from './generate.mjs';
import { referenceFiles } from './verify.mjs';

const json = async file => JSON.parse(await readFile(new URL(file,import.meta.url),'utf8'));
const reference = await referenceFiles();
const fixture = await json('fixture.json');
const checkpoint = await json('checkpoint.json');
const first = issueKey(), second = issueKey(), third = issueKey();
const {fixture:book,checkpoint:pins} = issueFixture(reference,first,second);
const [open,rotate,renew] = book.records;
const head = record => claimDigest(record.claim).toString('hex');
const verify = (doc=book,policy=pins,data=reference) => verifyBook(doc,policy,data);
const replace = (i,entry) => ({...book,records:book.records.map((x,j)=> i === j ? entry : x)});
const swapped = (bytes,index=0) => { const result = Buffer.from(bytes); result[index] ^= 1; return result; };
function extend(doc,entry,keys=doc.keys) { return {...doc,keys,records:[...doc.records,entry]}; }

test('published evidence, all historical authorization steps and pinned head replay',() => {
  const result = verify(fixture,checkpoint);
  assert.equal(result.epoch,1);
  assert.equal(result.activeKey,fixture.records[1].claim.successor);
  assert.deepEqual(result.history.map(r=>r.action),['open','rotate','renew']);
  assert.equal(result.scope.tokenId,'2001');
});
test('wrong independently trusted root, stale tip and valid alternate branch fail',() => {
  assert.throws(()=>verify(book,{...pins,root:third.public.id}),/signer/);
  assert.throws(()=>verify({...book,records:[open,rotate]}),/checkpoint/);
  const alternate = signRecord({...rotate.claim,successor:third.public.id},[first,third]);
  const branch = {...book,keys:[first.public,third.public],records:[open,alternate]};
  assert.equal(verify(branch,{...pins,head:head(alternate)}).activeKey,third.public.id);
  assert.throws(()=>verify(branch),/checkpoint/);
});
test('planned rotation requires both valid ML-DSA-65 signatures in signer order',() => {
  assert.throws(()=>verify(replace(1,{...rotate,signatures:[rotate.signatures[0]]})),/signature count/);
  assert.throws(()=>verify(replace(1,{...rotate,signatures:[...rotate.signatures].reverse()})),/signature/);
  assert.throws(()=>verify(replace(1,signRecord(rotate.claim,[first,third]))),/signature/);
});
test('old or unregistered keys cannot sign as the new authority',() => {
  assert.throws(()=>verify(replace(2,signRecord(renew.claim,[first]))),/signature/);
  assert.throws(()=>verify(replace(2,signRecord({...renew.claim,signer:first.public.id},[first]))),/active signer/);
  assert.throws(()=>verify(replace(2,signRecord(renew.claim,[third]))),/signature/);
});
test('key epochs increase only upon rotation and retired keys stay retired',() => {
  assert.throws(()=>verify(replace(1,signRecord({...rotate.claim,epoch:0},[first,second]))),/epoch/);
  const reuse = signRecord({...rotate.claim,seq:3,epoch:2,parent:head(renew),signer:second.public.id,successor:first.public.id},[second,first]);
  assert.throws(()=>verify(extend(book,reuse),{...pins,head:head(reuse)}),/reuse/);
});
test('the key holder cannot change token, collection, chain, historical head or pixel identity',() => {
  for (const patch of [{tokenId:'2002'},{chainId:'1'},{collection:'0x'+'1'.repeat(40)},
      {legacyHead:'1'.repeat(64)},{pixelSha256:'2'.repeat(64)},{width:95},{height:71}]) {
    const changed = signRecord({...renew.claim,...patch},[second]);
    assert.throws(()=>verify(replace(2,changed),{...pins,head:head(changed)}),/scope or pixels/);
  }
});
test('replay, reordered history and wrong parent are rejected',() => {
  assert.throws(()=>verify(extend(book,renew)),/sequence/);
  assert.throws(()=>verify({...book,records:[open,renew,rotate]}),/sequence/);
  const changed = signRecord({...renew.claim,parent:head(open)},[second]);
  assert.throws(()=>verify(replace(2,changed),{...pins,head:head(changed)}),/parent/);
});
test('renewal measures RGB bytes and the actual reference JPEG preview',() => {
  for (const field of ['rgb','jpeg']) assert.throws(()=>verify(book,pins,{...reference,[field]:swapped(reference[field])}),/Evidence digest mismatch/);
});
test('renewal covers the complete prior signed bytes including fresh equivalent signatures',() => {
  for (const field of ['claimBytes','signature','publicKey']) {
    const legacyRecords = reference.legacyRecords.map((r,i)=>i===0?{...r,[field]:swapped(r[field])}:r);
    assert.throws(()=>verify(book,pins,{...reference,legacyRecords}),/Prior signed evidence/);
  }
  const resigned = signRecord(rotate.claim,[first,second]);
  assert.equal(head(resigned),head(rotate));
  assert.notDeepEqual(resigned.signatures,rotate.signatures);
  assert.throws(()=>verify(replace(1,resigned)),/Prior signed evidence/);
});
test('wrong purpose, unknown suite, unexpected fields and ambiguous field encodings fail',() => {
  for (const patch of [{profile:'strata.press.mint'},{suite:'future-suite'},{action:'transfer'},
      {chainId:'31337\n'},{tokenId:'02001'},{seq:'2'},{pixelSha256:renew.claim.pixelSha256.toUpperCase()},
      {delegated:true},{successor:second.public.id}]) {
    assert.throws(()=>verify(replace(2,{...renew,claim:{...renew.claim,...patch}})));
  }
});
test('historical checkpoints can replay independently; a later rotation and renewal bind all prior evidence',() => {
  assert.equal(verify({...book,keys:[first.public],records:[open]},{...pins,head:head(open)}).epoch,0);
  const later = signRecord({...rotate.claim,seq:3,epoch:2,parent:head(renew),signer:second.public.id,successor:third.public.id},[second,third]);
  const extended = extend(book,later,[...book.keys,third.public]);
  const final = signRecord({...renew.claim,seq:4,epoch:2,parent:head(later),signer:third.public.id,
    evidenceSha384:evidenceDigest(reference.legacyRecords,extended.records,extended.keys)},[third]);
  const result = verify(extend(extended,final),{...pins,head:head(final)});
  assert.equal(result.activeKey,third.public.id);
  assert.equal(result.history.length,5);
});
