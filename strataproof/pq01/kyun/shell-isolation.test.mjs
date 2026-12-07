import test from 'node:test';
import assert from 'node:assert/strict';
import {chmod,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {execFileSync,spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createPQHandler} from '../host/runtime.mjs';
import {createEngine} from '../host/engine.mjs';
import {pqCrypto} from '../host/crypto/vendor.mjs';
import {readRules} from '../host/pack.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));

// Docker is replaced with a harness checking the public-only mount and invoking
// the real packaged node program. Root sees root-only 0600 keys in its namespace.
test('root shell signs on the host while both unprivileged container invocations receive public data only',async t=>{
  if(spawnSync('unshare',['-Ur','true']).status!==0)return t.skip('Linux user namespaces unavailable');
  const dir=await mkdtemp(join(tmpdir(),'strata-root-flow-'));
  try {
    await mkdir(join(dir,'bin'));
    const bin=join(dir,'bin/docker'), mock=join(dir,'transport.mjs');
    await writeFile(bin,`#!/usr/bin/env python3
import os,sys,stat
a=sys.argv[1:]
if a==['info']: sys.exit(0)
assert a[0]=='run' and a.count('--mount')==1 and a[a.index('--user')+1]=='1000:1000' and '--read-only' in a
m=a[a.index('--mount')+1]
assert m.startswith('type=bind,src=') and m.endswith(',dst=/release/pq01,readonly') and 'strataproof-pq01-isolated' not in m
src=m[len('type=bind,src='):].split(',dst=',1)[0]
assert stat.S_IMODE(os.stat(src).st_mode)&5==5
assert all('publisher.pk8' not in fs for _,_,fs in os.walk(src))
for name in ['host','host/engine.mjs','host/crypto/vendor.mjs','kyun/isolated.mjs']:
    assert stat.S_IMODE(os.stat(os.path.join(src,name)).st_mode)&4
assert a[-2] in ['prepare','submit']
os.execvp('node',['node','--import',os.environ['FIXTURE_DIR']+'/transport.mjs',src+'/kyun/isolated.mjs',*a[-2:]])
`);
    await chmod(bin,0o755);
    await writeFile(mock,`import fs from 'node:fs';
import {createHash,createPublicKey,verify} from 'node:crypto';
const d=process.env.FIXTURE_DIR, record=JSON.parse(fs.readFileSync(d+'/record.json'));
const spki=fs.readFileSync(d+'/spki','utf8').trim(), identity=createHash('sha256').update(Buffer.from(spki,'base64')).digest('hex');
globalThis.fetch=async(url,init)=>{
 const u=new URL(url);
 if(u.pathname.endsWith('/receipts/'+record.sha256+'.json'))return Response.json(record);
 if(u.pathname!=='/api/proof/pq01/kyun/isolated')throw Error(u.pathname);
 if(init.method==='POST'){
   const {receiptSha256,signature}=JSON.parse(init.body);
   const message=JSON.stringify(['strata.pq01.kyun-replay/1',u.origin,receiptSha256,'regenerated-and-verified']);
   const key=createPublicKey({key:Buffer.from(spki,'base64'),type:'spki',format:'der'});
   if(receiptSha256!==record.sha256 || !verify(null,Buffer.from(message),key,Buffer.from(signature,'base64')))return Response.json({},{status:401});
   fs.writeFileSync(d+'/ack',JSON.stringify({message,signature,publisherSpki:spki,publisherSha256:identity}));
 }
 return Response.json({publisherSource:'dedicated-pin',enrolledPublisher:identity,latestReceiptSha256:record.sha256,attestation:fs.existsSync(d+'/ack')?JSON.parse(fs.readFileSync(d+'/ack')):null});
};`);
    let value=null, version=0;
    const store={get:async()=>value?{json:async()=>JSON.parse(value),etag:String(version)}:null,put:async(k,d)=>{value=d;return {etag:String(++version)};}};
    const handler=createPQHandler(await readRules(),createEngine(pqCrypto),{draw:()=> '01'.repeat(32)});
    const req=(s,post=false)=>handler(new Request('https://fixture.invalid/api/proof/pq01/'+s,{method:post?'POST':'GET'}),{BUCKET:store}).then(r=>r.json());
    await req('freeze',true);await req('draw',true);let state;
    for(let i=0;i<40;i++){state=await req('run',true);if(state.state==='complete')break;}
    assert.equal(state.state,'complete');
    const receipt=await req('receipts/'+state.latest.receiptSha256+'.json');
    await writeFile(join(dir,'record.json'),JSON.stringify(receipt));
    const script='bash pq01/kyun/install.sh identify >"$FIXTURE_DIR/spki"\nbash pq01/kyun/install.sh attest-isolated';
    const result=execFileSync('unshare',['-Ur','bash','-ec',script],{cwd:root,encoding:'utf8',
      env:{...process.env,FIXTURE_DIR:dir,XDG_STATE_HOME:join(dir,'state'),PATH:join(dir,'bin')+':'+process.env.PATH}});
    assert.equal(JSON.parse(result).verified,true);
    assert.equal(JSON.parse(result).receiptSha256,receipt.sha256);
    assert.deepEqual(JSON.parse(result).attestation,JSON.parse(await readFile(join(dir,'ack'),'utf8')));
  }finally{await rm(dir,{recursive:true,force:true});}
});
