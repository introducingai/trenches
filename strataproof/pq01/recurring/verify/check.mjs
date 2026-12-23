// Replay the 10 public receipts, the separately measured Captionist receipt and all eight inclusion paths.
// Install the bundled pq01/press and pq01/recurring dependencies. Every JSON-RPC call is read-only.
import assert from 'node:assert/strict';
import {AbiCoder, Interface, getAddress, getBytes, getCreateAddress, keccak256, id} from 'ethers';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {pqCrypto} from '../../host/crypto/vendor.mjs';
import {leaf, node, openingDigest, runtimeCodeHash, chainId} from '../../press/core.mjs';

const artifact = JSON.parse(await readFile(new URL('../contracts/artifact.json', import.meta.url)));
const iface = new Interface(artifact.abi);
const coder = AbiCoder.defaultAbiCoder();
const baselineHash = '0x200760939db8ccbd7cb9a375d66a44b7e7896618d3429acbb0705da2cff14069';
const baselineRegistry = '0x988261f3B9E2CF18EB1f6D7538b6A253F81cf8ac';
const printTopic = '0x9c91866fe17d90fb2572080613221a0c429683cf4043374bda10eba008226fde';
const baselineEvidence = JSON.parse(await readFile(new URL('../baseline/captionist-five.json',import.meta.url)));

async function mined(rpc, hash) {
  assert.match(hash, /^0x[\da-f]{64}$/i);
  const [receipt, tx] = await Promise.all([
    rpc('eth_getTransactionReceipt',[hash]), rpc('eth_getTransactionByHash',[hash])
  ]);
  assert.ok(receipt && tx, 'Missing public receipt or transaction for '+hash);
  assert.equal(receipt.status,'0x1','Transaction reverted');
  assert.equal(receipt.transactionHash.toLowerCase(), hash.toLowerCase());
  assert.equal(tx.hash.toLowerCase(), hash.toLowerCase());
  assert.equal(receipt.blockHash, tx.blockHash);
  assert.equal(receipt.transactionIndex, tx.transactionIndex);
  const block = await rpc('eth_getBlockByNumber',[receipt.blockNumber,false]);
  assert.equal(receipt.blockHash,block?.hash,'Receipt is outside the canonical chain');
  assert.equal(block.transactions[Number(receipt.transactionIndex)].toLowerCase(), hash.toLowerCase());
  if(tx.chainId != null) assert.equal(Number(tx.chainId),chainId);
  assert.equal(BigInt(tx.value),0n);
  return {tx,receipt,timestamp:Number(block.timestamp),hash,block:Number(block.number),blockHash:block.hash,
    pos:Number(receipt.transactionIndex),gasUsed:Number(receipt.gasUsed)};
}

function pressEvents(step, press) {
  for (const log of step.receipt.logs) {
    assert.equal(getAddress(log.address),press,'Unexpected event emitter');
    assert.equal(log.transactionHash,step.tx.hash);
    assert.equal(log.blockHash,step.blockHash);
    assert.equal(Boolean(log.removed),false);
  }
  return step.receipt.logs.map(log=>iface.parseLog(log));
}

async function baseline(rpc) {
  const obs=await mined(rpc,baselineHash);
  assert.equal(getAddress(obs.tx.to),baselineRegistry);
  assert.ok(!obs.receipt.contractAddress);
  assert.equal(obs.tx.input.slice(0,10),'0x1f787ac5');
  const prints=obs.receipt.logs.filter(l=>l.topics[0]===printTopic&&getAddress(l.address)===baselineRegistry);
  assert.equal(baselineEvidence.outputs.length,5);
  assert.deepEqual(prints.map(log=>log.topics[3]),baselineEvidence.outputs.map(row=>row.outputId));
  assert.equal(obs.gasUsed,17945918);
  return {transactionHash:obs.hash,block:obs.block,blockHash:obs.blockHash,printCount:prints.length,
    gasUsed:obs.gasUsed,gasPerPrint:obs.gasUsed/prints.length};
}

export async function verifyRun(rpc, hashes) {
  assert.equal(Number(await rpc('eth_chainId',[])),chainId);
  assert.equal(hashes.length,10,'Expected setup, open and eight distinct claim transaction hashes');
  assert.equal(new Set(hashes.map(x=>x.toLowerCase())).size,10);
  const steps=[];
  for(const hash of hashes) steps.push(await mined(rpc,hash));
  const [setup,open,...claims]=steps;
  assert.ok(setup.block<open.block,'Expected opening on a press deployed in an earlier block');
  for(let i=1;i<steps.length;i++) {
    const p=steps[i-1],s=steps[i];
    assert.ok(p.block<s.block||(p.block===s.block&&p.pos<s.pos),'Incorrect transaction order');
  }
  assert.equal(setup.tx.to,null);
  const press=getAddress(setup.receipt.contractAddress);
  assert.equal(press,getCreateAddress({from:setup.tx.from,nonce:setup.tx.nonce}));
  assert.equal(setup.tx.input.slice(0,artifact.bytecode.length),artifact.bytecode);
  const tail='0x'+setup.tx.input.slice(artifact.bytecode.length);
  const types=['bytes32','bytes32','uint16'];
  const [edition,keyHash,cap]=coder.decode(types,tail);
  assert.equal(coder.encode(types,[edition,keyHash,cap]),tail);
  assert.equal(edition,id('strata.research.pq01.recurring-eight.v1'));
  assert.equal(cap,16n);
  assert.equal(pressEvents(setup,press).length,0);
  const last=claims.at(-1);
  const tag={blockHash:last.blockHash,requireCanonical:true};
  assert.equal(keccak256(await rpc('eth_getCode',[press,tag])),runtimeCodeHash);
  const verifier='0xB758993b30a4Ac00dDd45592551a6d35C33388d6';
  assert.equal(keccak256(await rpc('eth_getCode',[verifier,tag])),'0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f');
  for(const [offset,step] of steps.slice(1).entries()){
    assert.equal(getAddress(step.tx.from),getAddress(setup.tx.from));
    assert.equal(BigInt(step.tx.nonce),BigInt(setup.tx.nonce)+BigInt(offset+1),'Unaccounted payer transaction between measured steps');
    assert.equal(getAddress(step.tx.to),press);
    assert.ok(!step.receipt.contractAddress);
  }

  const parsed=iface.parseTransaction({data:open.tx.input});assert.equal(parsed.name,'open');
  const [header,pk,sig]=parsed.args;
  assert.equal(getBytes(pk).length,1952);assert.equal(getBytes(sig).length,3309);
  assert.equal(keccak256(pk),keyHash);
  assert.equal(header.count,8n);assert.equal(header.epoch,1n);assert.equal(header.nonce,1n);
  const digest=openingDigest(press,keyHash,cap,header,edition);
  assert.ok(pqCrypto.verify(getBytes(sig),getBytes(digest),getBytes(pk)),'Invalid authorization signature');
  const opened=pressEvents(open,press);assert.equal(opened.length,1);assert.equal(opened[0].name,'Opened');
  const opening=opened[0].args;
  assert.deepEqual([opening.epoch,opening.nonce,opening.root,opening.signedDigest,opening.validAfter,opening.expiresAt,opening.count],
    [header.epoch,header.nonce,header.root,digest,header.validAfter,header.expiresAt,header.count]);
  const impressions=[];
  const numbers=new Set(),positions=new Set();
  for(const claim of claims){
    const call=iface.parseTransaction({data:claim.tx.input});assert.equal(call.name,'issue');
    const [epoch,nonce,index,number,recipient,path]=call.args;
    assert.equal(epoch,header.epoch);assert.equal(nonce,header.nonce);
    assert.equal(getAddress(recipient),getAddress(setup.tx.from));
    assert.ok(index>=0n&&index<8n&&!positions.has(index));
    assert.ok(number>=1n&&number<=8n&&!numbers.has(number));
    positions.add(index);numbers.add(number);
    let hash=leaf(index,number,recipient),ordinal=index;
    assert.equal(path.length,3);
    for(const sibling of path){
      hash=(ordinal & 1n)===0n?node(hash,sibling):node(sibling,hash);
      ordinal>>=1n;
    }
    assert.equal(hash,header.root);
    const logs=pressEvents(claim,press);
    assert.equal(logs.length,1);assert.equal(logs[0].name,'Impression');
    const a=logs[0].args;
    assert.deepEqual([a.epoch,a.nonce,a.index,a.number,a.recipient],[epoch,nonce,index,number,recipient]);
    impressions.push({id:Number(number),position:Number(index),recipient,transactionHash:claim.hash,
      block:claim.block,blockHash:claim.blockHash,gasUsed:claim.gasUsed});
  }
  for (const step of steps.slice(1)) {
    assert.ok(step.timestamp>=Number(header.validAfter)&&step.timestamp<Number(header.expiresAt));
  }
  async function view(name,args=[]){
    const data=iface.encodeFunctionData(name,args);
    return iface.decodeFunctionResult(name,await rpc('eth_call',[{to:press,data},tag]));
  }
  const [actualEdition,activeKey,actualCap,issued,batch]=await Promise.all([
    view('edition'),view('controllerKeyHash'),view('cap'),view('issued'),view('batches',[header.epoch,header.nonce])
  ]);
  assert.equal(actualEdition[0],edition);assert.equal(activeKey[0],keyHash);
  assert.equal(actualCap[0],cap);assert.equal(issued[0],8n);
  assert.equal(batch.used,255n);assert.equal(batch.count,8n);assert.equal(batch.root,header.root);
  const stored=await Promise.all(impressions.map(x=>view('recipientOf',[x.id])));
  for(let i=0;i<impressions.length;i++)assert.equal(stored[i][0],impressions[i].recipient);
  const reference=await baseline(rpc);
  const claimsGas=claims.reduce((total,x)=>total+x.gasUsed,0);
  const recurring=open.gasUsed+claimsGas;
  const perPrint=recurring/impressions.length;
  const step=s=>({transactionHash:s.hash,block:s.block,blockHash:s.blockHash,gasUsed:s.gasUsed});
  return {schema:'strata.recurring-press.comparison/1',chainId,contractAddress:press,runtimeCodeHash,
    edition,controllerKeyHash:keyHash,batchRoot:header.root,openedOnce:true,signatureChecks:1,
    setup:step(setup),open:step(open),claims:impressions,postState:{block:last.block,blockHash:last.blockHash,
      cap:Number(cap),issued:8,spentMask:255},baseline:reference,gas:{setup:setup.gasUsed,open:open.gasUsed,
      claims:claimsGas,openPlusClaims:recurring,openPlusClaimsPerPrint:perPrint,
      setupOpenAndClaims:setup.gasUsed+recurring,perPrintMinusBaseline:perPrint-reference.gasPerPrint,
      percentChangeFromBaseline:(perPrint/reference.gasPerPrint-1)*100}};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const endpoint=process.env.RH_TESTNET_RPC||'https://rpc.testnet.chain.robinhood.com';
  let sequence=0;
  async function rpc(method,params) {
    const id=++sequence;
    const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({id,jsonrpc:'2.0',method,params}),signal:AbortSignal.timeout(45000)});
    if(!res.ok) throw Error('RPC HTTP '+res.status);
    const data=await res.json();if(data.error)throw Error(method+': '+data.error.message);
    assert.equal(data.id,id);
    return data.result;
  }
  let hashes=process.argv.slice(2);
  if(hashes.length===0){
    const recorded=JSON.parse(await readFile(new URL('../robinhood-comparison.json',import.meta.url)));
    hashes=[recorded.setup,recorded.open,...recorded.claims].map(step=>step.transactionHash);
  }
  const result=await verifyRun(rpc,hashes);
  console.log(JSON.stringify(result,null,2));
}
