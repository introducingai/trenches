// Differential press conformance using the archived v1 deployment and the adoption build.
import assert from 'node:assert/strict';
import {createServer} from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {setTimeout as sleep} from 'node:timers/promises';
import {pqCrypto} from '../../host/crypto/vendor.mjs';
const {AbiCoder,Interface,ZeroAddress,getAddress,getBytes,hexlify,id,keccak256,sha256}=createRequire(new URL('../../press/package.json',import.meta.url))('ethers');
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
const json=async path=>JSON.parse(await read(path));
const coder=AbiCoder.defaultAbiCoder();
const [legacy,candidate,parts,zkReceipts,old,baselineRuntime]=await Promise.all([
  json('../../recurring/contracts/artifact.json'),json('../contract/artifact.json'),json('../../../pq03/zknox/artifact.json'),
  json('../../../pq03/prior-deploy/deployments.json'),json('../../press/local-rehearsal.json'),read('../../ownership/marketplace/MLDSA65Verifier.runtime.hex')
]);
const server=createServer().listen(0,'127.0.0.1');await once(server,'listening');const {port}=server.address();await new Promise(done=>server.close(done));
const child=spawn(process.env.ANVIL_BIN||'anvil',['--host','127.0.0.1','--port',String(port),'--hardfork','osaka','--chain-id','46630','--timestamp','1893456000','--gas-limit','80000000','--silent'],{stdio:['ignore','ignore','inherit']});
let bootError;child.on('error',e=>{bootError=e});let requestId=0;
async function rpc(method,params) {
  const n=++requestId;const r=await fetch('http://127.0.0.1:'+port,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:n,method,params}),signal:AbortSignal.timeout(30000)});
  const p=await r.json();assert.equal(p.id,n);if(p.error)throw Object.assign(Error(p.error.message),{rpcData:p.error.data});return p.result;
}
const key=pqCrypto.keygen(Uint8Array.from({length:32},(_,i)=>i+1));
const alternate=pqCrypto.keygen(new Uint8Array(32).fill(2));
const pk=hexlify(key.publicKey),keyHash=keccak256(pk);
const [helper,verifier,adapter]=zkReceipts.deployments;
const adapterAPI=new Interface(parts.components.adapter.abi);
const releaseV1=id('strata.pq01.expiring-press.v1');
const releaseV2=id('strata.pq01.expiring-press.zknox.v2');
const edition=id('strata.research.pq01.recurring-eight.v1');
const tag=async()=>Number((await rpc('eth_getBlockByNumber',['latest',false])).timestamp);
let owner,other;
async function send(to,data) {
  const hash=await rpc('eth_sendTransaction',[{from:owner,...(to?{to}:{}),data,gas:'0x2faf080',value:'0x0'}]);
  for(let i=0;i<150;i++){const receipt=await rpc('eth_getTransactionReceipt',[hash]);if(receipt){assert.equal(receipt.status,'0x1');return receipt;}await sleep(20);}
  throw Error('Local receipt unavailable for '+hash);
}
async function call(to,iface,name,args) {
  const data=iface.encodeFunctionData(name,args);return iface.decodeFunctionResult(name,await rpc('eth_call',[{to,from:other,data,gas:'0x2faf080'},'latest']));
}
const sign=(digest,withKey=key)=>hexlify(pqCrypto.sign(getBytes(digest),withKey.secretKey));
const merkleLeaf=(i,n,who)=>keccak256(coder.encode(['bytes32','uint8','uint16','address'],[id('StrataPressIssueV1'),i,n,who]));
function node(a,b){return keccak256(coder.encode(['bytes32','bytes32','bytes32'],[id('StrataPressNodeV1'),a,b]));}
function eightLeaves(who) {
  const levels=[Array.from({length:8},(_,i)=>merkleLeaf(i,i+1,who))];while(levels.at(-1).length>1){const last=levels.at(-1);levels.push(Array.from({length:last.length/2},(_,i)=>node(last[i*2],last[i*2+1])));}
  return {root:levels.at(-1)[0],paths:levels[0].map((_,i)=>levels.slice(0,-1).map((level,j)=>level[(i>>j)^1]))};
}
async function install(part,deployment,dependency) {
  const tail=dependency?coder.encode(['address'],[dependency]).slice(2):'';
  const local=(await send(null,part.bytecode+tail)).contractAddress;
  const code=await rpc('eth_getCode',[local,'latest']);
  assert.equal(keccak256(code),deployment.runtimeKeccak256);assert.equal(sha256(code).slice(2),deployment.runtimeSha256);
  await rpc('anvil_setCode',[deployment.address,code]);await rpc('anvil_setNonce',[deployment.address,'0x1']);
}
function reverted(message) {
  return e=>{assert(e.rpcData?.startsWith('0x08c379a0'),String(e));const [actual]=coder.decode(['string'],'0x'+e.rpcData.slice(10));assert.match(actual,message);return true;};
}
async function run(artifact,release,isPrepared) {
  const api=new Interface(artifact.abi);
  const pressFor=async cap=>(await send(null,artifact.bytecode+api.encodeDeploy([edition,keyHash,cap]).slice(2))).contractAddress;
  const address=await pressFor(8);const code=await rpc('eth_getCode',[address,'latest']);assert.equal(keccak256(code),artifact.runtimeCodeHash);
  const view=(name,args=[])=>call(address,api,name,args);
  const tx=(name,args)=>send(address,api.encodeFunctionData(name,args));
  const controls=[];
  async function reject(label,name,args,pattern) {
    await assert.rejects(()=>view(name,args),reverted(pattern));controls.push({case:label,outcome:'rejected'});
  }
  assert.equal((await view('RELEASE'))[0],release);
  assert.equal((await view('issued'))[0],0n);
  const start=await tag();const window={validAfter:start-60,expiresAt:start+600};
  const h=(epoch,nonce,root,count=1,opts={})=>({epoch,nonce,...window,count,root,...opts});
  const signed=async(header,signingKey=key)=>sign((await view('openingDigest',[header]))[0],signingKey);
  const tree=eightLeaves(other),opening=h(1,1,tree.root,8);
  const signature=await signed(opening);
  const headerType='tuple(uint64 epoch,uint64 nonce,uint48 validAfter,uint48 expiresAt,uint8 count,bytes32 root)';
  const domainDigest=domain=>keccak256(coder.encode(['bytes32','bytes32','uint256','address','bytes32','bytes32','uint16',headerType],
    [id('StrataPressOpenV1'),domain,46630,address,edition,keyHash,8,opening]));
  assert.equal((await view('openingDigest',[opening]))[0],domainDigest(release));
  const issue=(nonce,index,num,proof=[],who=other,epoch=1)=>[epoch,nonce,index,num,who,proof];
  const auth=async(header)=>tx('open',[header,pk,await signed(header)]);
  if(isPrepared){
    assert.equal((await call(adapter.address,adapterAPI,'verifyPrepared',[sha256(pk),(await view('openingDigest',[opening]))[0],signature]))[0],false);
    await assert.rejects(()=>view('open',[opening,pk,signature]),reverted(/ML-DSA|unprepared|unknown/i));
    await send(adapter.address,adapterAPI.encodeFunctionData('prepareKey',[pk]));
    assert.equal((await call(adapter.address,adapterAPI,'verifyPrepared',[sha256(pk),(await view('openingDigest',[opening]))[0],signature]))[0],true);
  }
  await reject('signature cannot cross verifier releases','open',[opening,pk,sign(domainDigest(isPrepared?releaseV1:releaseV2))],/ML-DSA/i);
  const preparedNonce=isPrepared?await rpc('eth_getTransactionCount',[verifier.address,'latest']):null;
  await reject('claim before opening','issue',issue(1,0,1,tree.paths[0]),/^position$/);
  const future=h(1,9,tree.root,8,{validAfter:start+500});
  await reject('batch cannot open before validAfter','open',[future,pk,await signed(future)],/^inactive$/);
  const over=h(1,9,tree.root,8,{validAfter:start,expiresAt:start+604801});
  await reject('window capped at seven days','open',[over,pk,await signed(over)],/^window$/);
  await reject('wrong controller public key','open',[opening,hexlify(alternate.publicKey),await signed(opening,alternate)],/key|controller/i);
  await reject('wrong controller signature','open',[opening,pk,await signed(opening,alternate)],/ML-DSA/i);
  const otherInstance=await pressFor(8);
  const siblingDigest=(await call(otherInstance,api,'openingDigest',[opening]))[0];
  await reject('controller digest binds instance','open',[opening,pk,sign(siblingDigest)],/ML-DSA/i);
  await reject('shape is capped at 32 per root','open',[{...opening,count:33},pk,signature],/^shape$/);
  await auth(opening);
  await reject('open nonce cannot repeat','open',[opening,pk,signature],/^nonce used$/);
  await reject('receipt leaf cannot be substituted','issue',issue(1,0,1,tree.paths[0],owner),/^membership$/);
  await reject('wrong Merkle path depth','issue',issue(1,0,1),/^depth$/);
  await reject('zero recipient refused','issue',issue(1,0,1,tree.paths[0],ZeroAddress),/^impression$/);
  for(let i=0;i<8;i++) {
    const args=issue(1,i,i+1,tree.paths[i]);
    const receipt=await tx('issue',args);assert.equal(receipt.logs.length,1);
    const im=api.parseLog(receipt.logs[0]);assert.equal(im.name,'Impression');assert.equal(im.args.number,BigInt(i+1));assert.equal(im.args.recipient,other);
  }
  await reject('action can be consumed once','issue',issue(1,0,1,tree.paths[0]),/^claimed$/);
  const duplicate=h(1,2,merkleLeaf(0,1,other));
  await auth(duplicate);await reject('distinct batches cannot issue same numbered impression','issue',issue(2,0,1),/^impression$/);
  const ninth=h(1,3,merkleLeaf(0,9,other));await auth(ninth);
  assert.equal((await view('recipientOf',[9]))[0],ZeroAddress);
  assert.equal((await view('batches',[1,3])).used,0n);
  await reject('out-of-range print refused','issue',issue(3,0,9),/^impression$/);
  assert.equal((await view('batches',[1,3])).used,0n);assert.equal((await view('issued'))[0],8n);
  const now=await tag(),expiresAt=now+15,expiring=h(1,4,merkleLeaf(0,4,owner),1,{expiresAt});
  await auth(expiring);
  await rpc('evm_setNextBlockTimestamp',[expiresAt]);await rpc('evm_mine',[]);
  await reject('cached authorization expires exactly at cutoff','issue',issue(4,0,4,[],owner),/^inactive$/);
  const signedEarly=h(1,5,tree.root,8),earlySignature=await signed(signedEarly);
  const deadline=expiresAt+300,revocation=sign((await view('revocationDigest',[1,deadline]))[0]);
  await reject('open signature cannot revoke','revokeEpoch',[1,deadline,pk,earlySignature],/ML-DSA/i);
  await tx('revokeEpoch',[1,deadline,pk,revocation]);
  await reject('revocation retires open root','issue',issue(3,0,9),/^epoch$/);
  await reject('revocation retires signed unopened root','open',[signedEarly,pk,earlySignature],/^epoch\/nonce$/);
  await reject('old revocation cannot replay','revokeEpoch',[1,deadline,pk,revocation],/^stale revocation$/);
  await auth(h(2,1,tree.root,8));
  assert.equal((await view('epoch'))[0],2n);
  // A fresh 16-print edition mirrors the live cap and exercises a valid new batch with the same prepared key.
  const cap16=await pressFor(16);
  for(const [nonce,number,permitted] of [[1,9,true],[2,17,false]]) {
    const header=h(1,nonce,merkleLeaf(0,number,other));
    const args=[header,pk,sign((await call(cap16,api,'openingDigest',[header]))[0])];await send(cap16,api.encodeFunctionData('open',args));
    const claim=issue(nonce,0,number);
    if(permitted)await send(cap16,api.encodeFunctionData('issue',claim));
    else await assert.rejects(()=>call(cap16,api,'issue',claim),reverted(/^impression$/));
  }
  assert.equal((await call(cap16,api,'issued',[]))[0],1n);assert.equal((await call(cap16,api,'recipientOf',[9]))[0],other);
  if(isPrepared)assert.equal(await rpc('eth_getTransactionCount',[verifier.address,'latest']),preparedNonce);
  return {runtimeCodeHash:keccak256(code),release,controls,cap:{cap:8,issued:8,refused:9,spentMaskForRefusedClaim:0},
    cap16:{accepted:9,refused:17},rotatedEpoch:2,keyPreparations:isPrepared?1:0};
}
try {
  for(let i=0;i<100&&!owner;i++){if(bootError)throw bootError;try{[owner,other]=(await rpc('eth_accounts',[])).map(getAddress);}catch{await sleep(50);}}
  assert(owner);assert.equal(await rpc('eth_chainId',[]),'0xb626');
  const legacyAddress='0xB758993b30a4Ac00dDd45592551a6d35C33388d6';
  const raw=baselineRuntime.trim();assert.equal(keccak256(raw),'0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f');await rpc('anvil_setCode',[legacyAddress,raw]);
  await install(parts.components.helper,helper);await install(parts.components.verifier,verifier,helper.address);await install(parts.components.adapter,adapter,verifier.address);
  const reference=await run(legacy,releaseV1,false),candidateResult=await run(candidate,releaseV2,true);
  assert.deepEqual(reference.controls,candidateResult.controls);assert.deepEqual(reference.cap,candidateResult.cap);
  for(const label of old.policyNegativeControls)assert(reference.controls.some(c=>c.case===label),'Missing original control '+label);
  const {controls,cap,...ref}=reference;const {controls:otherControls,cap:otherCap,...adopted}=candidateResult;
  const report={schema:'strata.pq01.adoption.policy-conformance/1',chainId:46630,venue:'local-anvil',passed:true,
    reference:ref,candidate:adopted,matchedPolicyControls:controls,publishedPolicyControls:old.policyNegativeControls,cap,
    preparedProfile:{unpreparedAuthorizationRejected:true,oneSetupServesMultipleBatchesAndEditions:true,expandedKeyContractsCreatedAfterSetup:0},
    components:zkReceipts.deployments.map(({role,address,runtimeKeccak256})=>({role,address,runtimeKeccak256}))};
  const output=process.argv.includes('--claim-depth')?
    await import('../claim-depth.mjs').then(m=>m.measureClaimDepth({candidate,rpc,call,send,sign,keyHash,pk,recipient:other,edition,merkleLeaf,node})):report;
  console.log(JSON.stringify(output,null,2));
} finally {key.secretKey.fill(0);alternate.secretKey.fill(0);child.kill();}
