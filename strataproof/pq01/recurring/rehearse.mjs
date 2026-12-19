// Run locally with Anvil. Uses one research verifier runtime with its published hash.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {getAddress,getBytes,hexlify,Interface,keccak256} from 'ethers';
import {prepareRecurring,checkRecurringReceipts,cap,edition,verifier,verifierRuntimeHash} from './core.mjs';
import {leaf,openingDigest} from '../press/core.mjs';
import {pqCrypto} from '../host/crypto/vendor.mjs';
const artifact=JSON.parse(await readFile(new URL('./contracts/artifact.json',import.meta.url)));
const iface=new Interface(artifact.abi);
const runtime=(await readFile(new URL('../ownership/marketplace/MLDSA65Verifier.runtime.hex',import.meta.url),'utf8')).trim();
assert.equal(keccak256(runtime),verifierRuntimeHash);
const seed=Uint8Array.from({length:32},(_,i)=>i+1); // Public reproducible, local-only test identity.
const server=createServer();
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const port=server.address().port;
await new Promise(resolve=>server.close(resolve));
const proc=spawn(process.env.ANVIL_BIN||'anvil',['--host','127.0.0.1','--port',String(port),'--chain-id','46630','--hardfork','cancun',
  '--timestamp','1796688000','--gas-limit','60000000','--silent'],{stdio:['ignore','ignore','inherit']});
let procError;proc.on('error',e=>{procError=e;});
async function rpc(method,params) {
  const r=await fetch('http://127.0.0.1:'+port,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  const j=await r.json();if(j.error)throw Error(j.error.message);return j.result;
}
try {
  for(let i=0;i<100;i++){try{if(await rpc('eth_chainId',[])==='0xb626')break;}catch{}if(procError)throw procError;if(proc.exitCode!==null)throw Error('Anvil exited '+proc.exitCode);await sleep(50);}
  assert.equal(await rpc('eth_chainId',[]),'0xb626');
  await rpc('anvil_setCode',[verifier,runtime]);
  const [owner,other]=(await rpc('eth_accounts',[])).map(getAddress);
  const timestamp=Number(BigInt((await rpc('eth_getBlockByNumber',['latest',false])).timestamp));
  const plan=prepareRecurring({artifact,sender:owner,nonce:0,timestamp,seed});
  async function send(tx) {
    const hash=await rpc('eth_sendTransaction',[{...tx,gas:'0x2000000'}]);
    for(let i=0;i<100;i++){
      const receipt=await rpc('eth_getTransactionReceipt',[hash]);
      if(receipt){assert.equal(receipt.status,'0x1');return hash;}
      await sleep(25);
    }
    throw Error('Missing local receipt');
  }
  const call=(tx)=>rpc('eth_call',[tx,'latest']);
  const read=async(name,args=[])=>iface.decodeFunctionResult(name,await call({to:plan.address,data:iface.encodeFunctionData(name,args)}));
  const hashes=[await send(plan.setup)];
  assert.equal(keccak256(await rpc('eth_getCode',[plan.address,'latest'])),artifact.runtimeCodeHash);
  assert.equal((await read('issued'))[0],0n);
  await assert.rejects(()=>call(plan.claims[0]),/position/);
  // A receiver may relay a valid claim but cannot redirect the committed recipient.
  hashes.push(await send(plan.open));
  const original=iface.decodeFunctionData('issue',plan.claims[0].data);
  const redirect={...plan.claims[0],data:iface.encodeFunctionData('issue',[1,1,0,1,other,original[5]])};
  await assert.rejects(()=>call(redirect),/membership/);
  await assert.rejects(()=>call(plan.open),/nonce used/);
  for(const tx of plan.claims)hashes.push(await send(tx));
  await assert.rejects(()=>call(plan.claims[0]),/claimed/);
  const checked=await checkRecurringReceipts({rpc,plan,hashes});
  await assert.rejects(()=>checkRecurringReceipts({rpc,plan,hashes:[...hashes.slice(0,-1),hashes.at(-2)]}),/distinct/);
  await assert.rejects(()=>checkRecurringReceipts({rpc,plan:{...plan,root:'0x'+'ff'.repeat(32)},hashes}),/profile/);
  // Local auxiliary operation after all eight measured claims, excluded from measured totals.
  const h={epoch:1,nonce:2,validAfter:timestamp-60,expiresAt:timestamp+86400,count:1,root:leaf(0,9,owner)};
  const keys=pqCrypto.keygen(seed);
  try{
    const digest=openingDigest(plan.address,plan.controllerKeyHash,cap,h,edition);
    const sig=hexlify(pqCrypto.sign(getBytes(digest),keys.secretKey));
    const tx=(name,args)=>({from:owner,to:plan.address,data:iface.encodeFunctionData(name,args),value:'0x0'});
    await send(tx('open',[h,hexlify(keys.publicKey),sig]));
    await send(tx('issue',[1,2,0,9,owner,[]]));
    assert.equal((await read('issued'))[0],9n);
    assert.equal((await read('recipientOf',[9]))[0],owner);
  }finally{keys.secretKey.fill(0);}
  const latest=await rpc('eth_blockNumber',[]);
  const after=await checkRecurringReceipts({rpc,plan,hashes});
  assert.deepEqual(after,checked,'Block-scoped first-round evidence should survive later batches');
  const report={environment:'private local Anvil, chain ID 46630, no public inclusion',...checked,
    localControls:{secondBatchOnSameAddress:true,issuedAfterAdditionalLocalBatch:9,extraControlsEndBlock:Number(BigInt(latest))}};
  if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
}finally{proc.kill();}
