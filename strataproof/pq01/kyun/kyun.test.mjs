import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,createPublicKey,generateKeyPairSync,randomBytes,sign,verify} from 'node:crypto';
import {mkdtemp,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createKyunHandler} from './handler.mjs';
import {getPrivateKey,run} from './cli.mjs';
import {handleRelay} from '../../relay/handler.mjs';
const origin = 'https://local.example';
const base = '/api/proof/pq01';
const pin = createHash('sha256').update('fixture receipt').digest('hex');
function setup() {
  const values = new Map();
  const bucket = {
    async get(key) {const data = values.get(key);return data===undefined ? null : {text:async()=>data,json:async()=>JSON.parse(data)};},
    async put(key,data,opts) {if(opts.onlyIf.get('If-None-Match')==='*' && values.has(key)) return null;values.set(key,data);return {etag:'1'};}
  };
  const ticket = randomBytes(32);
  const config = {enrollmentHash:createHash('sha256').update(ticket).digest('hex')};
  const env = {BUCKET:bucket};
  const head = {state:'complete',latest:{receiptSha256:pin}};
  const kyun = createKyunHandler(async()=>Response.json(head));
  const transport = async(url,options)=>{
    const req = new Request(url,options);
    const path = new URL(url).pathname;
    if (path==='/api/relay/enroll') return handleRelay(req,env,config);
    if (path===base) return Response.json(head);
    if (path===base+'/receipts/'+pin+'.json') return Response.json({sha256:pin});
    return kyun(req,env);
  };
  const replayer = async (receipt,hash) => {assert.equal(receipt.sha256,pin);assert.equal(hash,pin);return {verified:true};};
  return {transport,head,options:{transport,replayer,site:origin,ticket:ticket.toString('hex')}};
}
test('local replay, private owner enrollment, publication, acknowledgement and immutable retry',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'strata-kyun-test-'));
  try {
    const {transport,options}=setup();
    const keyPath=join(dir,'publisher.pk8');
    const opts={keyPath,...options};
    assert.equal((await run({...opts,mode:'replay'})).verdict.verified,true);
    const status=()=>transport(origin+base+'/kyun').then(x=>x.json());
    assert.equal((await status()).enrolledPublisher,null);
    await assert.rejects(run({...opts,mode:'enroll',replayer:async()=>({verified:false})}));
    assert.equal((await status()).enrolledPublisher,null);
    await assert.rejects(run({...opts,mode:'enroll',ticket:'0'.repeat(64)}),/401/);
    assert.equal((await status()).enrolledPublisher,null);
    const result=await run({...opts,mode:'enroll'});
    const stored=(await status()).attestation;
    assert.deepEqual(result.confirmedAttestation,stored);
    assert.equal((await stat(keyPath)).mode & 0o777,0o600);
    assert.ok(verify(null,Buffer.from(stored.message),createPublicKey({key:Buffer.from(stored.publisherSpki,'base64'),type:'spki',format:'der'}),Buffer.from(stored.signature,'base64')));
    assert.deepEqual((await run({...opts,mode:'attest'})).confirmedAttestation,stored);
    const other=join(dir,'other.pk8');await getPrivateKey(other,true);
    await assert.rejects(run({...opts,mode:'enroll',keyPath:other}),/already-enrolled/);
    assert.deepEqual((await status()).attestation,stored);
  } finally {await rm(dir,{recursive:true,force:true});}
});
test('server rejects an absent owner, unmatched receipt, unsigned or foreign assertion, excess input and pending match',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'strata-kyun-test-'));
  try {
    const {transport,options,head}=setup();
    const post=body=>transport(origin+base+'/kyun',{method:'POST',body:JSON.stringify(body)});
    assert.equal((await post({})).status,401);
    await run({...options,mode:'enroll',keyPath:join(dir,'pub.pk8')});
    assert.equal((await post({})).status,400);
    assert.equal((await post({p:'x'.repeat(4096)})).status,400);
    const forge=sign(null,Buffer.from('other'),generateKeyPairSync('ed25519').privateKey).toString('base64');
    assert.equal((await post({receiptSha256:'0'.repeat(64),signature:forge})).status,409);
    assert.equal((await post({receiptSha256:pin,signature:forge})).status,401);
    head.state='running';assert.equal((await post({receiptSha256:pin,signature:forge})).status,409);
    assert.equal((await (await transport(origin+base+'/kyun')).json()).attestation,null);
  } finally {await rm(dir,{recursive:true,force:true});}
});
