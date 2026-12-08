import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {setTimeout as wait} from 'node:timers/promises';

const hash='0x8733a3aad8ceb6a3793888de290e65d0dbc4f12fc9b4e89d59384fb317ecbaed';
const verifier='0xB758993b30a4Ac00dDd45592551a6d35C33388d6';
const publicEndpoint=process.env.RH_TESTNET_RPC||'https://rpc.testnet.chain.robinhood.com';
const artifact=JSON.parse(await readFile(new URL('../press/artifact.json',import.meta.url)));
const evidence=JSON.parse(await readFile(new URL('../press/robinhood-receipt.json',import.meta.url)));
async function rpc(endpoint,method,params) {
  const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(45000)});
  if(!response.ok)throw Error('RPC HTTP '+response.status);
  const json=await response.json();
  if(json.error)throw Error(method+': '+json.error.message);
  return json.result;
}
const get=(method,params)=>rpc(publicEndpoint,method,params);
const [tx,r,chain]=await Promise.all([get('eth_getTransactionByHash',[hash]),get('eth_getTransactionReceipt',[hash]),get('eth_chainId',[])]);
assert.equal(Number(chain),46630);assert.equal(tx.hash,hash);assert.equal(tx.to,null);assert.equal(Number(r.status),1);
assert.equal(r.blockHash,evidence.blockHash);assert.equal(tx.blockHash,r.blockHash);assert.equal(r.contractAddress.toLowerCase(),evidence.contractAddress.toLowerCase());
const [block,runtime]=await Promise.all([get('eth_getBlockByNumber',[r.blockNumber,false]),get('eth_getCode',[verifier,'latest'])]);
assert.equal(block.hash,r.blockHash);assert.equal(Number(block.timestamp),evidence.minedTimestamp);assert.equal(Number(r.gasUsedForL1),0);
assert.equal(tx.input.startsWith(artifact.bytecode),true);assert.deepEqual(tx.accessList||[],[]);
const listen=createServer();
await new Promise((ok,no)=>listen.once('error',no).listen(0,'127.0.0.1',ok));
const port=listen.address().port;await new Promise(ok=>listen.close(ok));
const exe=process.env.ANVIL_BIN||'anvil';
const client=spawn(exe,['--port',String(port),'--host','127.0.0.1','--chain-id','46630','--hardfork','cancun','--timestamp',String(Number(block.timestamp)-120),'--base-fee','0','--gas-limit','60000000','--silent'],{stdio:'ignore'});
let launchError;client.on('error',e=>{launchError=e;});
const local=(method,params=[])=>rpc('http://127.0.0.1:'+port,method,params);
const input=Buffer.from(tx.input.slice(2),'hex');
const initBytes=Buffer.from(artifact.bytecode.slice(2),'hex');
const codeBytes=Buffer.from(artifact.deployedBytecode.slice(2),'hex');
const calldataGas=buf=>buf.reduce((sum,x)=>sum+(x===0?4:16),0);
// Adjacent instruction offsets in the released Solidity 0.8.28 via-IR initialization code.
// See README for the boundary convention and how to read its map.
const checkpoints=[
  ['initialized',277,0x60,0x55],
  ['beforeVerifierCall',1089,0xfa,undefined],
  ['afterVerifierCall',1090,0x90,0xfa],
  ['opened',1273,0x60,0xa4],
  ['firstImpression',1642,0x61,0xa4],
  ['secondImpression',1993,0x51,0xa4]
];
try {
  for(let i=0;i<100;i++){try{if(await local('eth_chainId')==='0xb626')break;}catch{}if(launchError)throw launchError;await wait(50);}
  assert.equal(await local('eth_chainId'),'0xb626');
  assert.equal(await local('web3_sha3',[artifact.bytecode]),'0xf213c3141be26dcaae083e51b348bbc1786b2da43fefccdeb8de260a44ca3cae');
  assert.equal(await local('web3_sha3',[artifact.deployedBytecode]),'0x295295c89155f3829deabdf58e75b5af2af7db537e063077883486ee02d48fdb');
  assert.equal(await local('web3_sha3',[tx.input]),evidence.initCodeHash);
  assert.equal(await local('web3_sha3',[runtime]),'0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f');
  await local('anvil_setCode',[verifier,runtime]);
  await local('anvil_setNonce',[tx.from,tx.nonce]);
  await local('anvil_setBalance',[tx.from,'0x1000000000000000000']);
  await local('anvil_impersonateAccount',[tx.from]);
  const localVersion=await local('web3_clientVersion');
  async function replay(data) {
    const snapshot=await local('evm_snapshot');
    try{
      await local('evm_setNextBlockTimestamp',[Number(block.timestamp)]);
      const h=await local('eth_sendTransaction',[{from:tx.from,data,gas:tx.gas,nonce:tx.nonce,value:tx.value,gasPrice:tx.gasPrice}]);
      let result;
      for(let i=0;i<200&&!result;i++){result=await local('eth_getTransactionReceipt',[h]);if(!result)await wait(30);}
      assert(result,'Local transaction was not mined');
      assert.equal(Number(result.status),1);
      assert.equal(result.contractAddress.toLowerCase(),r.contractAddress.toLowerCase());
      const deployed=await local('eth_getCode',[result.contractAddress,'latest']);
      assert.equal(deployed,data===tx.input?artifact.deployedBytecode:'0x');
      return result;
    }finally {assert.equal(await local('evm_revert',[snapshot]),true);}
  }
  const original=await replay(tx.input);
  const actual=Number(r.gasUsed),all=Number(original.gasUsed);
  const logs=receipt=>receipt.logs.map(({address,topics,data})=>({address:address.toLowerCase(),topics,data}));
  assert.deepEqual(logs(original),logs(r));assert.equal(all,actual,'Unmodified local execution must reproduce the public receipt before attribution');
  const cut={};
  for(const [name,pc,op,previous] of checkpoints) {
    assert.equal(initBytes[pc],op);if(previous!==undefined)assert.equal(initBytes[pc-1],previous);
    const probe=Buffer.from(input);probe[pc]=0; // STOP costs zero. Correct its changed calldata price below.
    const result=await replay('0x'+probe.toString('hex'));
    const expectedCount={initialized:0,beforeVerifierCall:0,afterVerifierCall:0,opened:1,firstImpression:2,secondImpression:3}[name];
    assert.deepEqual(logs(result),logs(r).slice(0,expectedCount));
    cut[name]=Number(result.gasUsed)+calldataGas(input)-calldataGas(probe);
  }
  const intrinsic={transactionBase:21000,createSurcharge:32000,initcodeWordMetering:2*Math.ceil(input.length/32),creationBytecodeCalldata:calldataGas(initBytes),constructorArgumentsCalldata:calldataGas(input.subarray(initBytes.length))};
  const framing=Object.values(intrinsic).reduce((a,b)=>a+b,0);
  const codeDeposit=codeBytes.length*200;
  const setup=cut.initialized-framing,finalize=all-cut.secondImpression-codeDeposit;
  const deployment=setup+finalize+codeDeposit;
  const open=cut.opened-cut.initialized,first=cut.firstImpression-cut.opened,second=cut.secondImpression-cut.firstImpression;
  assert.equal(framing+deployment+open+first+second,actual);
  assert(finalize>=0);
  console.log(JSON.stringify({schema:'strata.pq01.creation-gas-attribution/1',network:'Robinhood Chain testnet',chainId:46630,transactionHash:hash,contractAddress:r.contractAddress,blockNumber:Number(r.blockNumber),blockHash:r.blockHash,
    publicMeasurement:{gasUsed:actual,gasUsedForL1:Number(r.gasUsedForL1),source:'eth_getTransactionReceipt'},
    method:'Cancun EVM replay of mined calldata, sender, nonce, timestamp, verifier code and chain ID. Only the original total is a public receipt measurement. Attributions are reconstructed from initialization bytecode checkpoints.',
    replay:{engine:localVersion,gasUsed:all,differenceFromPublic:all-actual,allThreeEventsMatch:true,cutoffs:checkpoints.map(([phase,programCounter])=>({phase,programCounter,normalizedCumulativeGas:cut[phase]}))},
    gas:{sharedTransactionAndInput:framing,oneTimeDeploymentAndInitialization:deployment,openAndAuthorize:open,claimFirst:first,claimSecond:second,openAndIssueTwo:open+first+second,deploymentIncludingAllSharedOverhead:framing+deployment,partsSum:actual},
    detail:{intrinsic,setupExecution:setup,runtimeDeposit:codeDeposit,runtimeBytes:codeBytes.length,constructorReturn:finalize,verifierCallIncludingStaticcall:cut.afterVerifierCall-cut.beforeVerifierCall},
    sourceFiles:{compiler:artifact.compiler,creationCodeHash:artifact.creationCodeHash,runtimeCodeHash:artifact.runtimeCodeHash,verifierRuntimeKeccak256:'0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f'},
    interpretation:'One-time deployment includes initializing edition, cap, epoch and controller key hash, runtime deposit and constructor return. Transaction and input overhead is shown separately because the same transaction carries setup and authorization bytes. Opening includes root construction, the verifier call, storage and Opened emission. Claim slices end at each Impression event. Separate transactions have their own intrinsic gas, calldata and storage-access conditions.'},null,2));
}finally{client.kill('SIGTERM');}
