import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {setTimeout as sleep} from 'node:timers/promises';
import {Interface, getBytes, hexlify, keccak256, toQuantity, ZeroAddress} from 'ethers';
import {checkLocalCap} from './local-cap-control.mjs';
import {pqCrypto} from '../host/crypto/vendor.mjs';
import {prepareIssue,confirmReceipt,identifyIssue,edition,leaf,node,openingDigest,revocationDigest} from './core.mjs';

const artifact=JSON.parse(await readFile(new URL('artifact.json',import.meta.url),'utf8'));
const iface=new Interface(artifact.abi);
const verifier='0xB758993b30a4Ac00dDd45592551a6d35C33388d6';
const signerKey=Uint8Array.from({length:32},()=>8); // disposable local fixture only
const server=createServer();
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const port=server.address().port;
await new Promise(resolve=>server.close(resolve));
const proc=spawn(process.env.ANVIL_BIN||'anvil',['--host','127.0.0.1','--port',String(port),
  '--chain-id','46630','--hardfork','cancun','--gas-limit','60000000','--silent'],{stdio:'ignore'});
let procError;
proc.on('error',e=>{procError=e;});
const endpoint='http://127.0.0.1:'+port;
async function rpcAt(url,method,params) {
  const res=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({id:1,jsonrpc:'2.0',method,params}),signal:AbortSignal.timeout(45000)});
  if(!res.ok)throw Error('RPC HTTP '+res.status);
  const v=await res.json(); if(v.error)throw Error(v.error.message);return v.result;
}
const rpc=(method,params)=>rpcAt(endpoint,method,params);
const rejected=[];
try {
  for(let i=0;i<100;i++){try{if(await rpc('eth_chainId',[])==='0xb626')break;}catch{} if(procError)throw procError;await sleep(40);}
  assert.equal(Number(BigInt(await rpc('eth_chainId',[]))),46630);
  const runtime=process.env.VERIFIER_HEX?(await readFile(process.env.VERIFIER_HEX,'utf8')).trim():
    await rpcAt('https://robinhood-sepolia-rpc.publicnode.com','eth_getCode',[verifier,'latest']);
  assert.equal(keccak256(runtime),'0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f');
  await rpc('anvil_setCode',[verifier,runtime]);
  const [owner,other]=await rpc('eth_accounts',[]);
  const time=()=>rpc('eth_getBlockByNumber',['latest',false]).then(b=>Number(BigInt(b.timestamp)));
  const nonce=()=>rpc('eth_getTransactionCount',[owner,'pending']).then(Number);
  const send=async tx=>{
    const hash=await rpc('eth_sendTransaction',[{from:owner,gas:'0x1c9c380',...tx}]);
    for(let i=0;i<200;i++){
      const r=await rpc('eth_getTransactionReceipt',[hash]);
      if(r){assert.equal(BigInt(r.status),1n);return hash;}
      await sleep(25);
    }
    throw Error('Timed out waiting for local receipt');
  };
  const first=prepareIssue({sender:owner,nonce:await nonce(),timestamp:await time(),seed:signerKey,bytecode:artifact.bytecode});
  const hash=await send(first.transaction);
  const decoded=identifyIssue(await rpc('eth_getTransactionByHash',[hash]));
  assert.deepEqual(decoded,first.expected);
  const stored=await confirmReceipt(rpc,hash,decoded);
  assert.equal(stored.issued,2);assert.equal(stored.mlDsa65Checks,1);
  if(process.argv[2]==='--check-cap'){
    if(!process.argv[3])throw Error('Supply an output path after --check-cap');
    const control=await checkLocalCap({rpc,send,iface,owner,signerSeed:signerKey,stored});
    await writeFile(process.argv[3],JSON.stringify(control,null,2)+'\n');
  }
  const cap=6;
  const caseKey=pqCrypto.keygen(Uint8Array.from({length:32},()=>7));
  const key=hexlify(caseKey.publicKey),kh=keccak256(key);
  const sign=d=>hexlify(pqCrypto.sign(getBytes(d),caseKey.secretKey));
  const next=prepareIssue({sender:owner,nonce:await nonce(),timestamp:await time(),seed:signerKey,bytecode:artifact.bytecode});
  const {address,validAfter,expiresAt,root}=next.expected;
  const initial={epoch:1,nonce:1,validAfter,expiresAt,count:2,root};
  const sig=sign(openingDigest(address,kh,cap,initial));
  const tail=iface.encodeDeploy([edition,cap,key,validAfter,expiresAt,1,owner,sig]);
  await send({data:artifact.bytecode+tail.slice(2)});
  function data(name,args) {return {from:other,to:address,data:iface.encodeFunctionData(name,args)};}
  const use=(method,args)=>send(data(method,args));
  async function reject(label,method,args,reason) {
    await assert.rejects(()=>rpc('eth_call',[data(method,args),'latest']),new RegExp(reason));
    rejected.push(label);
  }
  const now=await time();
  function single(num,epoch,nonce,starts,ends,recipient=other){
    const h={epoch,nonce,validAfter:starts,expiresAt:ends,count:1,root:leaf(0,num,recipient)};
    return {h,s:sign(openingDigest(address,kh,cap,h)),args:[epoch,nonce,0,num,recipient,[]]};
  }
  const expiring=single(3,1,2,now,now+12), revocable=single(4,1,3,now,now+500), prepared=single(5,1,4,now,now+500);
  const future=single(4,1,5,now+90,now+600);
  await reject('batch cannot open before validAfter','open',[future.h,key,future.s],'inactive');
  const tooLong=single(4,1,6,now,now+7*86400+1);
  await reject('window capped at seven days','open',[tooLong.h,key,tooLong.s],'window');
  await use('open',[expiring.h,key,expiring.s]);
  await use('open',[revocable.h,key,revocable.s]);
  await reject('open nonce cannot repeat','open',[expiring.h,key,expiring.s],'nonce used');
  await reject('receipt leaf cannot be substituted','issue',[1,2,0,3,owner,[]],'membership');
  await reject('controller digest binds instance','open',[prepared.h,key,sign(openingDigest(other,kh,cap,prepared.h))],'ML-DSA');
  await reject('out-of-range print refused','issue',[1,2,0,7,other,[]],'impression');
  await rpc('evm_setNextBlockTimestamp',[now+12]);await rpc('evm_mine',[]);
  await reject('cached authorization expires exactly at cutoff','issue',expiring.args,'inactive');
  const deadline=now+300;
  await reject('open signature cannot revoke','revokeEpoch',[1,deadline,key,prepared.s],'ML-DSA');
  const revoke=sign(revocationDigest(address,kh,cap,1,deadline));
  await use('revokeEpoch',[1,deadline,key,revoke]);
  await reject('revocation retires open root','issue',revocable.args,'epoch');
  await reject('revocation retires signed unopened root','open',[prepared.h,key,prepared.s],'epoch');
  await reject('old revocation cannot replay','revokeEpoch',[1,deadline,key,revoke],'stale revocation');
  const active=single(5,2,4,now,now+500);
  await use('open',[active.h,key,active.s]);
  await use('issue',active.args);
  await reject('action can be consumed once','issue',active.args,'claimed');
  const repeated=single(5,2,5,now,now+500);
  await use('open',[repeated.h,key,repeated.s]);
  await reject('distinct batches cannot issue same numbered impression','issue',repeated.args,'impression');
  await reject('zero recipient refused','issue',[2,5,0,6,ZeroAddress,[]],'impression');
  caseKey.secretKey.fill(0);
  const result={schema:'strata.finite-press-rehearsal/1',venue:'private loopback Anvil, chain ID 46630; no public inclusion',
    pinnedVerifierCode:keccak256(runtime),trial:stored,policyNegativeControls:rejected};
  if(process.argv[2]&&process.argv[2]!=='--check-cap')await writeFile(process.argv[2],JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result));
} finally {proc.kill();}
