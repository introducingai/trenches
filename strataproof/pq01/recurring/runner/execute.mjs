import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {open,link,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {getAddress,keccak256,Transaction} from 'ethers';

export const chainId=46630;
export const payer='0x6145eCa20AEd882F15b1138a6D06Be3716Bf9674';
export const budget=300000000000000n; // 0.00030 test ETH for this entire commission.
export const gasPriceLimit=25000000n;
const maximumGas=16777216n;
const wait=ms=>new Promise(done=>setTimeout(done,ms));
const label=i=>i===0?'setup':i===1?'open':'claim-'+(i-1);
export async function readJSON(path) {
  try{return JSON.parse(await readFile(path,'utf8'));}
  catch(error){if(error.code==='ENOENT')return null;throw error;}
}

// The first complete file wins. Concurrent launches and recovery always use the same signed transaction.
export async function saveOnce(path,content) {
  const tmp=path+'.'+randomUUID(),bytes=JSON.stringify(content,null,2)+'\n';
  const handle=await open(tmp,'wx',0o600);
  try{
    try {await handle.writeFile(bytes);await handle.sync();}
    finally {await handle.close();}
    try {await link(tmp,path);}
    catch(error){if(error.code!=='EEXIST')throw error;}
    return await readJSON(path);
  } finally {await rm(tmp,{force:true});}
}

export function makeRPC(url) {
  let id=0;
  return async(method,params)=>{
    const requestId=++id;
    const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0',id:requestId,method,params}),signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw Error(method+' returned HTTP '+response.status);
    const body=await response.json();
    assert.equal(body.id,requestId,'Incorrect RPC response');
    if(body.error)throw Error(method+': '+body.error.message);
    return body.result;
  };
}

function checkEnvelope(record,transaction,wallet,index) {
  const signed=Transaction.from(record.raw);
  assert.equal(signed.chainId,BigInt(chainId));
  assert.equal(getAddress(signed.from),getAddress(wallet.address));
  assert.equal(signed.value,0n);
  assert.equal(signed.nonce,index);
  assert.equal(signed.type,0);
  assert.equal(signed.to,transaction.to?getAddress(transaction.to):null);
  assert.equal(signed.data,transaction.data.toLowerCase());
  assert.equal(signed.hash,record.hash);
  assert.equal(signed.hash,keccak256(record.raw));
  assert(signed.gasLimit>0n&&signed.gasLimit<=maximumGas&&signed.gasPrice>0n&&signed.gasPrice<=gasPriceLimit,'Fee limit');
  return signed;
}

async function ensureSigned({rpc,wallet,dir,transaction,step,spent}) {
  const path=join(dir,'step-'+step+'.json');
  let snapshot=await readJSON(path);
  if(!snapshot) {
    const [head,pending,balance,gasPrice,gasEst]=await Promise.all([
      rpc('eth_getTransactionCount',[wallet.address,'latest']),rpc('eth_getTransactionCount',[wallet.address,'pending']),
      rpc('eth_getBalance',[wallet.address,'pending']),rpc('eth_gasPrice',[]),rpc('eth_estimateGas',[transaction])]);
    assert.equal(BigInt(head),BigInt(step),'Unexpected mined payer nonce without a corresponding journal record');
    assert.equal(BigInt(pending),BigInt(step),'Unexpected pending payer nonce without a corresponding journal record');
    const price=BigInt(gasPrice),estimate=BigInt(gasEst),padded=(estimate*112n+99n)/100n+2000n;
    const limit=padded<maximumGas?padded:maximumGas;
    assert(price>0n&&price<=gasPriceLimit,'Current gas price exceeds this research run’s ceiling');
    assert(estimate>0n&&estimate<=limit,'Gas estimate exceeds transaction ceiling');
    const worst=limit*price;
    assert(worst+spent<=budget,'Aggregate fee ceiling');
    assert(BigInt(balance)>=worst,'Dedicated payer needs more Robinhood testnet gas');
    const raw=await wallet.signTransaction({nonce:step,type:0,chainId,gasPrice:price,gasLimit:limit,value:0n,
      to:transaction.to||null,data:transaction.data});
    snapshot=await saveOnce(path,{step,label:label(step),gasEstimate:estimate.toString(),raw,hash:keccak256(raw)});
  }
  const signed=checkEnvelope(snapshot,transaction,wallet,step);
  assert(spent+signed.gasLimit*signed.gasPrice<=budget,'Aggregate fee ceiling');
  return snapshot;
}

async function mined(rpc,step,wallet,snapshot) {
  let receipt=await rpc('eth_getTransactionReceipt',[snapshot.hash]);
  if(!receipt) {
    const existing=await rpc('eth_getTransactionByHash',[snapshot.hash]);
    if(!existing) {
      const [head,pending]=await Promise.all(['latest','pending'].map(tag=>rpc('eth_getTransactionCount',[wallet.address,tag])));
      assert.equal(BigInt(head),BigInt(step),'This nonce was consumed by a different or unindexed transaction');
      assert.equal(BigInt(pending),BigInt(step),'Another transaction may already be pending for this nonce');
      try {assert.equal((await rpc('eth_sendRawTransaction',[snapshot.raw])).toLowerCase(),snapshot.hash);}
      catch(error) {
        // An RPC can time out after accepting a transaction. Only the saved bytes may be retried.
        if(!(await rpc('eth_getTransactionByHash',[snapshot.hash])))throw error;
      }
    }
    const deadline=Date.now()+180000;
    do {await wait(1000);receipt=await rpc('eth_getTransactionReceipt',[snapshot.hash]);}
    while(!receipt&&Date.now()<deadline);
  }
  assert(receipt,'Receipt still pending, resume this same journal');
  assert.equal(receipt.transactionHash.toLowerCase(),snapshot.hash);
  assert.equal(getAddress(receipt.from),getAddress(wallet.address));
  assert.equal(BigInt(receipt.status),1n,'Public transaction reverted; further submissions stopped');
  const block=await rpc('eth_getBlockByNumber',[receipt.blockNumber,false]);
  assert.equal(block?.hash?.toLowerCase(),receipt.blockHash.toLowerCase(),'Receipt block is no longer canonical');
  return receipt;
}

export async function executePlan({rpc,wallet,dir,plan,expectedRuntime,onReceipt=()=>{}}) {
  assert.equal(Number(BigInt(await rpc('eth_chainId',[]))),chainId,'Unexpected network');
  const transactions=[plan.setup,plan.open,...plan.claims];
  assert.equal(transactions.length,10);
  assert.equal(getAddress(plan.recipient),getAddress(wallet.address));
  const hashes=[];
  let spent=0n;
  for(const [step,transaction] of transactions.entries()) {
    assert.equal(getAddress(transaction.from),getAddress(wallet.address));
    assert.equal(BigInt(transaction.value??0),0n);
    assert.equal(transaction.to?getAddress(transaction.to):null,step===0?null:getAddress(plan.address));
    const signed=await ensureSigned({rpc,wallet,dir,transaction,step,spent});
    const receipt=await mined(rpc,step,wallet,signed);
    if(step===0) {
      assert.equal(getAddress(receipt.contractAddress),getAddress(plan.address));
      assert.equal(keccak256(await rpc('eth_getCode',[plan.address,'latest'])),expectedRuntime);
    }
    assert.equal(receipt.to?getAddress(receipt.to):null,step===0?null:getAddress(plan.address));
    const fee=BigInt(receipt.gasUsed)*BigInt(receipt.effectiveGasPrice);
    spent+=fee;
    assert(spent<=budget,'Aggregate fee ceiling');
    hashes.push(signed.hash);
    onReceipt({kind:label(step),hash:signed.hash,block:Number(BigInt(receipt.blockNumber)),
      gasUsed:BigInt(receipt.gasUsed).toString(),feeWei:fee.toString(),totalFeeWei:spent.toString()});
  }
  return {hashes,feeWei:spent.toString()};
}
