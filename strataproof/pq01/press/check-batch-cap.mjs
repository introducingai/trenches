// Read only. Every state query and rejection uses the canonical inclusion block hash.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {getAddress, Interface, keccak256, ZeroAddress} from 'ethers';
import {identifyIssue,leaf,runtimeCodeHash,chainId} from './core.mjs';

const txHash=process.argv[2];
if(!/^0x[0-9a-fA-F]{64}$/.test(txHash||''))throw Error('Usage: node check-batch-cap.mjs TRANSACTION_HASH');
const endpoint=process.env.RH_TESTNET_RPC||'https://rpc.testnet.chain.robinhood.com';
const artifact=JSON.parse(await readFile(new URL('artifact.json',import.meta.url)));
const iface=new Interface(artifact.abi);
async function request(method,params) {
  const res=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({id:1,jsonrpc:'2.0',method,params}),signal:AbortSignal.timeout(45000)});
  if(!res.ok)throw Error('RPC HTTP '+res.status);
  const json=await res.json();assert.equal(json.id,1);
  return json;
}
async function get(method,params) {
  const res=await request(method,params);
  if(res.error)throw Error(method+': '+res.error.message);
  return res.result;
}

const [receipt,tx,network]=await Promise.all([get('eth_getTransactionReceipt',[txHash]),get('eth_getTransactionByHash',[txHash]),get('eth_chainId',[])]);
assert.equal(Number(BigInt(network)),chainId);
assert.equal(receipt?.transactionHash,txHash.toLowerCase());
assert.equal(receipt.status,'0x1');
assert.equal(tx.hash,receipt.transactionHash);
assert.equal(tx.blockHash,receipt.blockHash);
const intent=identifyIssue(tx);
assert.equal(getAddress(receipt.contractAddress),intent.address);
const block={blockHash:receipt.blockHash,requireCanonical:true};
const blockHeader=await get('eth_getBlockByNumber',[receipt.blockNumber,false]);
assert.equal(blockHeader.hash,block.blockHash);
assert(BigInt(blockHeader.timestamp)>=BigInt(intent.validAfter)&&BigInt(blockHeader.timestamp)<BigInt(intent.expiresAt));
const code=await get('eth_getCode',[intent.address,block]);
assert.equal(keccak256(code),runtimeCodeHash);
const read=async(name,args=[])=>iface.decodeFunctionResult(name,await get('eth_call',[{to:intent.address,data:iface.encodeFunctionData(name,args)},block]));
const [[cap],[issued],[first],[second],[third],batch]=await Promise.all([read('cap'),read('issued'),read('recipientOf',[1]),read('recipientOf',[2]),read('recipientOf',[3]),read('batches',[1,1])]);
assert.equal(cap,2n);assert.equal(issued,cap);assert.equal(first,intent.sender);assert.equal(second,intent.sender);assert.equal(third,ZeroAddress);
assert.equal(batch.count,2n);assert.equal(batch.root,intent.root);assert.equal(batch.used,3n);
async function refused(label,index,number,path,reason) {
  const args=[intent.epoch,intent.batchNonce,index,number,intent.sender,path];
  const call={from:intent.sender,to:intent.address,data:iface.encodeFunctionData('issue',args)};
  const {error}=await request('eth_call',[call,block]);
  assert.equal(error?.code,3);
  const decoded=iface.parseError(error.data);
  assert.equal(decoded?.name,'Error');assert.equal(decoded.args[0],reason);
  return {test:label,index,impressionNumber:number,returnedReason:reason,revertData:error.data,calldata:call.data};
}
const tests=await Promise.all([
  refused('replay the first genuine leaf and proof',0,1,[leaf(1,2,intent.sender)],'claimed'),
  refused('request impression three at spent position zero',0,3,[leaf(1,2,intent.sender)],'claimed'),
  refused('request impression three at a new position in the original batch',2,3,[],'position')
]);
const after=await get('eth_getBlockByNumber',[receipt.blockNumber,false]);assert.equal(after.hash,block.blockHash);
const result={schema:'strata.finite-press-cap-check/1',chainId,venue:'Robinhood Chain testnet',
  transactionHash:receipt.transactionHash,contractAddress:intent.address,blockNumber:Number(BigInt(receipt.blockNumber)),blockHash:block.blockHash,
  blockTimestamp:new Date(Number(BigInt(blockHeader.timestamp))*1000).toISOString(),rpcMethod:'eth_call with EIP-1898 blockHash and requireCanonical',stateOverrides:false,transactionsSent:0,
  runtimeKeccak256:runtimeCodeHash,cap:Number(cap),issued:Number(issued),recipients:{1:first,2:second,3:third},activeBatch:{epoch:1,nonce:1,count:Number(batch.count),usedMask:Number(batch.used)},tests,
  editionRule:'FinitePress._issue only assigns positive impression numbers at most cap, and each number must have no prior recipient. The contract has no cap setter or assignment clearing function. At the observed block all available numbers and batch positions are consumed.',
  scope:'The live requests stop at position or replay checks. An unused authorized position is required to exercise the separate impression-number limit directly.'};
console.log(JSON.stringify(result,null,2));
