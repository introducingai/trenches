import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync, sign} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {authorityOf, checkNext, checkSignature, messageOf, sha, signatureContext, zero} from './standard.mjs';
import {acceptEntry, loadInputs, measurePacket, replay} from './verify.mjs';

const read = async file => JSON.parse(await readFile(new URL(file,import.meta.url),'utf8'));
const [book,policy,inputs] = await Promise.all([read('./revisions.json'),read('./policy.json'),loadInputs()]);
const signer=authorityOf(book.authority,policy);
const [genesis,improved]=book.assets[0].revisions;
const identity=inputs.identities[0];
function signEntry(c,privateKey,context=signatureContext) {
  const data=messageOf(c);
  return {claim:c,claimSha256:data.toString('hex'),packetPath:improved.packetPath,
    signatureBase64:sign(null,data,{key:privateKey,context}).toString('base64')};
}
test('six issued claims recover the same three photographs at smaller charged size',async()=>{
  const result=await replay();
  assert.equal(result.assets.length,3);
  for(const a of result.assets){
    assert.equal(a.revisions,2);
    assert.ok(a.acceptedChargedBytes<a.firstChargedBytes && a.savedBytes>0);
  }
});
test('domain, token, parent, revision, dimensions, key and pixel identity bind an update',()=>{
  for(const change of [{chainId:'1'},{collection:'0x'+'1'.repeat(40)},{tokenId:'2002'},{parent:zero},{revision:2},
    {width:117},{height:88},{keyId:zero},{pixelSha256:zero}]){
    const c={...improved.claim,...change};
    assert.throws(()=>checkNext(c,genesis.claim,identity,policy));
    assert.throws(()=>checkSignature({...improved,claim:c,claimSha256:messageOf(c).toString('hex')},signer));
  }
});
test('verify the current head, prevent rollback/replay and reject equal size or reader substitution',()=>{
  assert.throws(()=>checkNext(improved.claim,improved.claim,identity,policy),/parent/);
  assert.throws(()=>checkNext(genesis.claim,improved.claim,identity,policy),/parent/);
  assert.throws(()=>checkNext({...improved.claim,packetBytes:genesis.claim.packetBytes},genesis.claim,identity,policy),/strict/);
  assert.throws(()=>checkNext({...improved.claim,readerSha256:zero},genesis.claim,identity,policy),/Reader substitution/);
});
test('reject malformed and wrong signatures, keys, role encoding and context',()=>{
  assert.throws(()=>authorityOf(book.authority,{...policy,keyId:zero}),/authority/);
  const bytes=Buffer.from(improved.signatureBase64,'base64');
  bytes[159]^=8;
  assert.throws(()=>checkSignature({...improved,signatureBase64:bytes.toString('base64')},signer),/signature/);
  assert.throws(()=>checkSignature({...improved,signatureBase64:'invalid'},signer),/base64/);
  assert.throws(()=>messageOf({...improved.claim,role:'mint'}),/claim shape/);
  const other=generateKeyPairSync('ml-dsa-65');
  assert.throws(()=>checkSignature(signEntry(improved.claim,other.privateKey),signer),/signature/);
  assert.throws(()=>checkSignature(signEntry(improved.claim,other.privateKey,Buffer.from('another-operation')),{key:other.publicKey}),/signature/);
});
test('even a correctly signed inaccurate measurement fails the retrieved bytes check',async()=>{
  const other=generateKeyPairSync('ml-dsa-65');
  const keyId=sha(other.publicKey.export({type:'spki',format:'der'}).subarray(22));
  const ownPolicy={...policy,keyId};
  const first={...genesis.claim,keyId};
  const claim={...improved.claim,keyId,parent:messageOf(first).toString('hex'),packetBytes:1};
  const entry=signEntry(claim,other.privateKey);
  await assert.rejects(()=>acceptEntry(entry,identity,first,inputs,ownPolicy,{key:other.publicKey}),/Measurement mismatch: packetBytes/);
});
test('a modified raw photograph or alternate file cannot supply a different image under a valid certificate',async()=>{
  const original=await readFile(new URL(genesis.packetPath,inputs.codec));
  const modified=Buffer.from(original);
  modified[modified.length-1]^=1;
  await assert.rejects(()=>measurePacket(modified,identity,inputs),/Different pixels/);
  await assert.rejects(()=>acceptEntry({...improved,packetPath:genesis.packetPath},identity,genesis.claim,inputs,policy,signer),/Measurement mismatch/);
  await assert.rejects(()=>acceptEntry({...improved,packetPath:'../profile/policy.json'},identity,genesis.claim,inputs,policy,signer),/Unexpected fixture path/);
});

test('a replaced reader is rejected before its module can run',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'strata-altered-reader-'));
  try {
    await Promise.all(['codec','photos'].map(path=>mkdir(join(dir,path))));
    await writeFile(join(dir,'photos/manifest.json'),'{}');
    await writeFile(join(dir,'codec/reader.mjs'),"throw Error('untrusted module executed')");
    await assert.rejects(()=>loadInputs(pathToFileURL(dir+'/')), /Unrecognized reader program/);
  } finally {await rm(dir,{recursive:true,force:true});}
});
