import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,createPrivateKey,generateKeyPairSync,sign} from 'node:crypto';
import {execFileSync,spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isolated} from './isolated.mjs';
import {createKyunHandler} from './handler.mjs';
const script=fileURLToPath(new URL('identify.sh',import.meta.url));
const base='/api/proof/pq01', origin='https://strataproof.z3c4.chatgpt.site', hash='a'.repeat(64);
function mock(pin) {
  const slots=new Map(),access=[];
  const bucket={async get(name){access.push(name);const s=slots.get(name);return s ? {json:async()=>JSON.parse(s),text:async()=>s}:null;},
    async put(name,data){access.push(name);if(slots.has(name))return null;slots.set(name,data);return {}; } };
  const hosted=async()=>Response.json({state:'complete',latest:{receiptSha256:hash}});
  const handler=createKyunHandler(hosted,pin);
  const transport=async(url,options)=>{
    if(url===origin+base+'/receipts/'+hash+'.json')return Response.json({sha256:hash});
    return handler(new Request(url,options),{BUCKET:bucket});
  };
  return {access,transport};
}
test('offline isolated setup handles concurrent launches and emits only stable public SPKI',async()=>{
 const home=await mkdtemp(join(tmpdir(),'strata-ident-'));
 try {
  function launch() {return new Promise((ok,fail)=>{const p=spawn('/bin/sh',[script],{env:{...process.env,XDG_STATE_HOME:home}});let out='';p.stdout.on('data',c=>out+=c);p.on('error',fail);p.on('exit',n=>n?fail(Error('identify exit '+n)):ok(out.trim()));});}
  const pubs=await Promise.all(Array.from({length:8},launch));assert.equal(new Set(pubs).size,1);assert.match(pubs[0],/^MCowBQYDK2VwAyEA[A-Za-z0-9+/]{43}=$/);
  const keyFile=join(home,'strataproof-pq01-isolated','publisher.pk8');assert.equal((await stat(keyFile)).mode&0o777,0o600);
  const canonical=execFileSync('openssl',['pkey','-inform','DER','-in',keyFile,'-pubout','-outform','DER']).toString('base64');
  assert.equal(canonical,pubs[0]);assert.equal(createPrivateKey({key:await readFile(keyFile),format:'der',type:'pkcs8'}).asymmetricKeyType,'ed25519');
 } finally {await rm(home,{force:true,recursive:true});}
});
test('dedicated route uses only its authorized pin and never reads or writes the legacy publisher slot',async()=>{
 const local=generateKeyPairSync('ed25519'),foreign=generateKeyPairSync('ed25519');
 const spki=local.publicKey.export({type:'spki',format:'der'}).toString('base64');
 const keyHash=createHash('sha256').update(Buffer.from(spki,'base64')).digest('hex');
 const noPin=mock(null);const pending=await (await noPin.transport(origin+base+'/kyun/isolated')).json();
 assert.equal(pending.enrolledPublisher,null);assert.deepEqual(noPin.access,[]);
 const {access,transport}=mock(spki);
 const regenerate=async()=>({verified:true,regeneratedSignatures:52,actionCount:49,receiptSha256:hash});
 const options={transport,spki,regenerate};
 await assert.rejects(isolated({...options,mode:'prepare',spki:foreign.publicKey.export({type:'spki',format:'der'}).toString('base64')}),/pin your isolated/);
 const message=await isolated({...options,mode:'prepare'});
 const signature=sign(null,Buffer.from(message),local.privateKey).toString('base64');
 await assert.rejects(isolated({...options,mode:'submit',message,signature:sign(null,Buffer.from(message),foreign.privateKey).toString('base64')}),/does not match/);
 const out=await isolated({...options,mode:'submit',message,signature});
 assert.equal(out.publisherSha256,keyHash);
 const preferred=await (await transport(origin+base+'/kyun')).json();
 assert.deepEqual(preferred.attestation,out.attestation);
 assert.ok(access.length>0 && access.every(i=>i.startsWith('strata.pq01.kyun.isolated/v1/')));
});
