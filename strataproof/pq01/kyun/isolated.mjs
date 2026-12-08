import assert from 'node:assert/strict';
import {createHash,createPublicKey,verify} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {reproduce} from './reproduce.mjs';

const origin='https://strataproof.z3c4.chatgpt.site';
const base='/api/proof/pq01';
const endpoint=base+'/kyun/isolated';
const validHash = s => typeof s==='string' && /^[a-f0-9]{64}$/.test(s);
const messageFor = h => JSON.stringify(['strata.pq01.kyun-replay/1',origin,h,'regenerated-and-verified']);
export async function isolated({mode,spki,signature=null,message=null,transport=fetch,regenerate=reproduce}) {
  assert.ok(['prepare','submit'].includes(mode));
  const keyDer=Buffer.from(spki,'base64'), key=createPublicKey({key:keyDer,format:'der',type:'spki'});
  assert.equal(key.asymmetricKeyType,'ed25519');
  assert.equal(keyDer.toString('base64'),spki);
  const identity=createHash('sha256').update(keyDer).digest('hex');
  async function call(path,options) {
    const response=await transport(origin+path,{...options,redirect:'error',signal:AbortSignal.timeout(45000)});
    if(!response.ok) throw Error(path+' returned HTTP '+response.status);
    return response.json();
  }
  const status=await call(endpoint);
  assert.ok(status.publisherSource==='dedicated-pin' && status.enrolledPublisher===identity,'The release must pin your isolated public key before attestation.');
  const hash=status.latestReceiptSha256;
  assert.ok(validHash(hash),'Wait for a completed hosted match.');
  if(mode==='prepare') {
    const r=await regenerate(await call(base+'/receipts/'+hash+'.json'),hash);
    assert.ok(r.verified && r.receiptSha256===hash && r.regeneratedSignatures===r.actionCount+3,'Local reconstruction failed.');
    return messageFor(hash);
  }
  assert.equal(message,messageFor(hash),'Expected the locally regenerated receipt');
  assert.ok(typeof signature==='string' && /^[A-Za-z0-9+/]{86}==$/.test(signature));
  assert.ok(verify(null,Buffer.from(message),key,Buffer.from(signature,'base64')),'Host signature does not match the dedicated key');
  await call(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({receiptSha256:hash,signature})});
  const after=await call(endpoint);
  const a=after.attestation;
  assert.ok(after.publisherSource==='dedicated-pin' && after.enrolledPublisher===identity && after.latestReceiptSha256===hash);
  assert.ok(a && a.publisherSpki===spki && a.publisherSha256===identity && a.signature===signature && a.message===message,'Missing or incorrect signed readback');
  return {verified:true,receiptSha256:hash,publisherSha256:identity,attestation:a};
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [mode,spki]=process.argv.slice(2);
  const input={mode,spki};
  if(mode==='submit'){
    const chunks=[]; let size=0;
    for await(const c of process.stdin){size+=c.length;assert.ok(size<=512);chunks.push(c);}
    const lines=Buffer.concat(chunks).toString('ascii').trimEnd().split('\n');assert.equal(lines.length,2);
    [input.message,input.signature]=lines;
  }
  const r=await isolated(input);
  process.stdout.write(mode==='prepare'?r:JSON.stringify(r,null,2)+'\n');
}
