import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { createPrivateKey, createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleRelay, signatureMessage } from './handler.mjs';
import { publishOnce } from './sender.mjs';

const sha = a => createHash('sha256').update(a).digest('hex');
const origin='https://strataproof.example';
class MemoryBucket {
  objects=new Map();
  async get(key){
    const data=this.objects.get(key);
    if(!data)return null;
    return {etag:sha(data),body:new Response(data).body,text:async()=>data.toString(),json:async()=>JSON.parse(data)};
  }
  async put(key,body,opts={}){
    const old=this.objects.get(key);
    if(opts.onlyIf instanceof Headers && opts.onlyIf.get('If-None-Match')==='*' && old)return null;
    if(opts.onlyIf?.etagMatches && (!old || sha(old)!==opts.onlyIf.etagMatches))return null;
    const buf=Buffer.from(body);
    this.objects.set(key,buf);
    return {etag:sha(buf)};
  }
}
test('Kyun publishes actual runner receipts and sealed rounds through authenticated R2 relay',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'strataproof-relay-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const state=join(dir,'state'), board=join(dir,'board'), publisherDir=join(dir,'keys'), ticketFile=join(dir,'ticket');
  const runner=fileURLToPath(new URL('../engine/runner.mjs',import.meta.url));
  const run=n=>execFileSync(process.execPath,[runner,'run','--rounds',String(n),'--state',state,'--public',board],{stdio:'pipe'});
  run(1);const bootstrapFeed=JSON.parse(await readFile(join(board,'results.json')));
  run(3);const local=JSON.parse(await readFile(join(board,'results.json')));
  const ticket=randomBytes(32);await writeFile(ticketFile,ticket.toString('hex')+'\n',{mode:0o600});
  const env={BUCKET:new MemoryBucket()},config={bootstrapFeed,enrollmentHash:sha(ticket)};
  const route=(url,init)=>handleRelay(new Request(url,init),env,config);
  const request=(p,init)=>route(origin+p,init);
  assert.equal(await handleRelay(new Request(origin+'/'),env,config),null);
  assert.equal((await request('/api/fleet/results.json')).status,404);
  assert.equal((await request('/api/relay/sync',{method:'POST',body:'{}'})).status,401);
  const other=generateKeyPairSync('ed25519').publicKey.export({type:'spki',format:'der'}).toString('base64');
  const enroll=val=>request('/api/relay/enroll',{method:'POST',body:JSON.stringify({ticket:val,publicKey:other})});
  assert.equal((await enroll('a'.repeat(64))).status,401);
  const options={site:origin,board,publisherDir,ticketFile};
  let fail=true;
  const intermittent=async(url,opts)=>{
    if(fail && opts?.headers?.['X-Strata-Kind']==='round'){fail=false;return new Response(null,{status:503});}
    return route(url,opts);
  };
  await assert.rejects(publishOnce({...options,transport:intermittent}),/HTTP 503/);
  assert.equal((await (await request('/api/relay/status')).json()).completedRounds,1);
  assert.equal((await enroll(ticket.toString('hex'))).status,409);
  await unlink(ticketFile);
  const key=createPrivateKey({key:await readFile(join(publisherDir,'publisher.pk8')),type:'pkcs8',format:'der'});
  function signed(kind,bytes,{audience=origin,send=bytes}={}){
    const h=sha(bytes),sig=sign(null,signatureMessage(audience,kind,h),key).toString('base64');
    return request('/api/relay/sync',{method:'POST',headers:{'X-Strata-Digest':h,'X-Strata-Kind':kind,'X-Strata-Signature':sig},body:send});
  }
  const r2=local.rounds[1], known=r2.jobs[0].receipt.sha256;
  const stageBytes=await readFile(join(board,'receipts',known+'.json'));
  assert.equal((await signed('receipt',stageBytes,{audience:'https://another.example'})).status,401);
  assert.equal((await signed('receipt',stageBytes,{send:Buffer.from('{}')})).status,400);
  const wrong=JSON.parse(stageBytes);
  wrong.candidate.unpublished='extra';
  assert.equal((await signed('receipt',Buffer.from(JSON.stringify(wrong)))).status,422);
  delete wrong.candidate.unpublished;wrong.seed='0'.repeat(64);
  assert.equal((await signed('receipt',Buffer.from(JSON.stringify(wrong)))).status,409);
  const pack=round=>Buffer.from(JSON.stringify({campaign:local.campaign,engine:local.engine,targetRounds:3,updatedAt:local.updatedAt,round}));
  assert.equal((await signed('round',pack(local.rounds[2]))).status,409);
  const broken=structuredClone(r2);broken.jobs[0].summary='altered';
  assert.equal((await signed('round',pack(broken))).status,409);
  assert.deepEqual(await publishOnce({...options,transport:route}),{completedRounds:3,appended:2});
  const feed=await (await request('/api/fleet/results.json')).json();
  assert.deepEqual(feed.rounds,local.rounds);
  assert.equal((await request('/api/fleet/receipts/'+known+'.json')).status,200);
  assert.equal(await (await request('/api/fleet/receipts/'+known+'.json',{method:'HEAD'})).text(),'');
  assert.equal((await signed('round',pack(r2))).status,409);
  assert.equal((await signed('round',pack(local.rounds[2]))).status,200);
  assert.deepEqual(await publishOnce({...options,transport:route}),{completedRounds:3,appended:0});
  assert.equal((await request('/api/fleet/receipts/private-key.json')).status,404);
  assert.equal((await request('/api/fleet/results.json',{method:'DELETE'})).status,404);
});
