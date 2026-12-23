import {AbiCoder,Interface,concat,getAddress,getBytes,getCreateAddress,hexlify,id,keccak256,toQuantity,ZeroAddress} from 'ethers';
import {pqCrypto} from '../host/crypto/vendor.mjs';
import {chainId,leaf,node,openingDigest,runtimeCodeHash} from '../press/core.mjs';

export const edition=id('strata.research.pq01.recurring-eight.v1');
export const cap=16;
export const count=8;
export const creationCodeHash='0x7b770502d0031a6d0eaf84cdee3b7f4c3d993bf86d169d6262e153d628f97fe8';
export const verifier='0xB758993b30a4Ac00dDd45592551a6d35C33388d6';
export const verifierRuntimeHash='0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f';
const headerType='tuple(uint64 epoch,uint64 nonce,uint48 validAfter,uint48 expiresAt,uint8 count,bytes32 root)';
const actions=new Interface([
  'function open('+headerType+' h,bytes key,bytes signature)',
  'function issue(uint64 epoch,uint64 nonce,uint8 index,uint16 number,address recipient,bytes32[] path)',
  'event Opened(uint64 indexed epoch,uint64 indexed nonce,bytes32 indexed root,bytes32 signedDigest,uint48 validAfter,uint48 expiresAt,uint8 count)',
  'event Impression(uint64 indexed epoch,uint64 indexed nonce,uint16 indexed number,uint8 index,address recipient)',
  'function cap() view returns (uint16)','function issued() view returns (uint16)','function epoch() view returns (uint64)',
  'function edition() view returns (bytes32)','function controllerKeyHash() view returns (bytes32)',
  'function recipientOf(uint16) view returns (address)',
  'function batches(uint64,uint64) view returns (bytes32 root,uint48 validAfter,uint48 expiresAt,uint8 count,uint32 used)'
]);
const coder=AbiCoder.defaultAbiCoder();
function requireValue(value,msg){if(!value)throw Error(msg);}

function treeFor(recipient) {
  const levels=[Array.from({length:count},(_,i)=>leaf(i,i+1,recipient))];
  while(levels.at(-1).length>1){
    const previous=levels.at(-1),next=[];
    for(let k=0;k<previous.length;k+=2)next.push(node(previous[k],previous[k+1]));
    levels.push(next);
  }
  const paths=levels[0].map((_,i)=>levels.slice(0,-1).map((level,depth)=>level[(i>>depth)^1]));
  return {root:levels.at(-1)[0],paths};
}
export function prepareRecurring({artifact,sender,nonce,timestamp,seed}) {
  requireValue(keccak256(artifact.bytecode)===creationCodeHash&&artifact.runtimeCodeHash===runtimeCodeHash,'Unknown benchmark creation/runtime bytecode');
  const owner=getAddress(sender),address=getCreateAddress({from:owner,nonce});
  requireValue(owner!==ZeroAddress,'Missing research payer');
  const now=Number(timestamp);
  requireValue(Number.isSafeInteger(now)&&now>60&&now<2**48-604800,'Invalid block timestamp');
  const validAfter=now-60,expiresAt=validAfter+7*86400;
  const keySeed=seed===undefined?crypto.getRandomValues(new Uint8Array(32)):Uint8Array.from(getBytes(seed));
  requireValue(keySeed.length===32,'Expected 32-byte ML-DSA seed');
  const pair=pqCrypto.keygen(keySeed);
  keySeed.fill(0);
  try{
    const publicKey=hexlify(pair.publicKey),controllerKeyHash=keccak256(publicKey);
    const {root,paths}=treeFor(owner);
    const header={epoch:1,nonce:1,validAfter,expiresAt,count,root};
    const signedDigest=openingDigest(address,controllerKeyHash,cap,header,edition);
    const signature=pqCrypto.sign(getBytes(signedDigest),pair.secretKey);
    requireValue(pqCrypto.verify(signature,getBytes(signedDigest),pair.publicKey),'Benchmark signature failed local verification');
    const call=(data)=>({from:owner,to:address,data,value:'0x0'});
    const setup={from:owner,value:'0x0',data:concat([artifact.bytecode,coder.encode(['bytes32','bytes32','uint16'],[edition,controllerKeyHash,cap])])};
    return {schema:'strata.pq01.recurring-intent/1',chainId,address,nonce:toQuantity(nonce),edition,cap,recipient:owner,
      controllerKeyHash,publicKey,validAfter,expiresAt,root,signedDigest,signature:hexlify(signature),setup,
      open:call(actions.encodeFunctionData('open',[header,publicKey,signature])),
      claims:paths.map((path,i)=>call(actions.encodeFunctionData('issue',[1,1,i,i+1,owner,path])))};
  }finally{pair.secretKey.fill(0);}
}

function validatePlan(plan) {
  const {root,paths}=treeFor(plan.recipient);
  const h={epoch:1,nonce:1,validAfter:plan.validAfter,expiresAt:plan.expiresAt,count,root};
  requireValue(plan.chainId===chainId&&plan.cap===cap&&plan.edition===edition&&plan.root===root&&plan.claims.length===count,'Unknown benchmark profile');
  requireValue(getCreateAddress({from:plan.recipient,nonce:plan.nonce})===plan.address,'Mismatched setup address');
  const data=getBytes(plan.setup.data);
  const expectedArgs=coder.encode(['bytes32','bytes32','uint16'],[edition,plan.controllerKeyHash,cap]);
  requireValue(keccak256(data.subarray(0,-96))===creationCodeHash&&hexlify(data.subarray(-96))===expectedArgs,'Unexpected setup input');
  requireValue(keccak256(plan.publicKey)===plan.controllerKeyHash&&plan.validAfter<plan.expiresAt&&plan.expiresAt-plan.validAfter<=7*86400,'Invalid controller or batch window');
  requireValue(openingDigest(plan.address,plan.controllerKeyHash,cap,h,edition)===plan.signedDigest&&pqCrypto.verify(getBytes(plan.signature),getBytes(plan.signedDigest),getBytes(plan.publicKey)),'Invalid batch signature');
  requireValue(plan.open.data===actions.encodeFunctionData('open',[h,plan.publicKey,plan.signature]),'Unexpected opening input');
  for(let i=0;i<count;i++){
    requireValue(plan.claims[i].data===actions.encodeFunctionData('issue',[1,1,i,i+1,plan.recipient,paths[i]]),'Unexpected claim calldata');
  }
}
export async function checkRecurringReceipts({rpc,plan,hashes}) {
  validatePlan(plan);
  requireValue(hashes.length===2+count&&hashes.every(h=>/^0x[0-9a-f]{64}$/i.test(h))&&new Set(hashes.map(h=>h.toLowerCase())).size===hashes.length,'Need ten distinct public transaction hashes');
  requireValue(Number(BigInt(await rpc('eth_chainId',[])))===chainId,'Wrong chain');
  const transactions=[plan.setup,plan.open,...plan.claims],rows=[];
  const blocks=new Map();
  for(const [index,hash] of hashes.entries()) {
    const [receipt,tx]=await Promise.all([rpc('eth_getTransactionReceipt',[hash]),rpc('eth_getTransactionByHash',[hash])]);
    requireValue(receipt&&tx&&BigInt(receipt.status)===1n&&receipt.transactionHash.toLowerCase()===hash.toLowerCase()&&tx.hash.toLowerCase()===hash.toLowerCase()&&tx.blockHash===receipt.blockHash,'Missing, failed, or mismatched transaction');
    const number=Number(BigInt(receipt.blockNumber)),txIndex=Number(BigInt(receipt.transactionIndex));
    let block=blocks.get(number);
    if(!block){block=await rpc('eth_getBlockByNumber',[receipt.blockNumber,false]);blocks.set(number,block);}
    requireValue(block?.hash===receipt.blockHash&&block.transactions[txIndex]?.toLowerCase()===hash.toLowerCase(),'Noncanonical inclusion');
    const previous=rows.at(-1);
    requireValue(!previous||number>previous.blockNumber||(number===previous.blockNumber&&txIndex>previous.transactionIndex),'Incorrect transaction order');
    const expected=transactions[index];
    requireValue(BigInt(tx.value)===0n&&tx.input.toLowerCase()===expected.data.toLowerCase()&&getAddress(tx.from)===plan.recipient,'Transaction does not match approved benchmark');
    if(index===0){
      requireValue(tx.to===null&&getAddress(receipt.contractAddress)===plan.address&&BigInt(tx.nonce)===BigInt(plan.nonce)&&receipt.logs.length===0,'Setup included unexpected actions');
    }else{
      requireValue(getAddress(tx.to)===plan.address&&receipt.logs.length===1&&getAddress(receipt.logs[0].address)===plan.address,'Unexpected contract or log count');
      const event=actions.parseLog(receipt.logs[0]),a=event?.args;
      requireValue(a&&a.epoch===1n&&a.nonce===1n,'Wrong batch in receipt');
      if(index===1){
        requireValue(event.name==='Opened'&&a.root===plan.root&&a.signedDigest===plan.signedDigest&&Number(a.validAfter)===plan.validAfter&&Number(a.expiresAt)===plan.expiresAt&&Number(a.count)===count,'Unexpected root opening');
      }else{
        requireValue(event.name==='Impression'&&Number(a.number)===index-1&&Number(a.index)===index-2&&a.recipient===plan.recipient,'Mismatched impression');
      }
    }
    rows.push({step:index===0?'setup':index===1?'open':'claim',...(index>=2?{impression:index-1}:{}),hash,
      blockNumber:number,blockHash:block.hash,transactionIndex:txIndex,status:1,gasUsed:Number(BigInt(receipt.gasUsed))});
  }
  requireValue(rows[0].blockNumber<rows[1].blockNumber,'Opening must occur on a press deployed in an earlier block');
  const pinned=toQuantity(rows.at(-1).blockNumber);
  const code=await rpc('eth_getCode',[plan.address,pinned]),verifierCode=await rpc('eth_getCode',[verifier,pinned]);
  requireValue(keccak256(code)===runtimeCodeHash&&keccak256(verifierCode)===verifierRuntimeHash,'Unexpected deployed press or verifier code');
  async function state(name,args=[],at=pinned){
    const data=actions.encodeFunctionData(name,args);
    return actions.decodeFunctionResult(name,await rpc('eth_call',[{to:plan.address,data},at]));
  }
  const [registry,controller,limit,issued,epoch,batch]=await Promise.all(
    [['edition'],['controllerKeyHash'],['cap'],['issued'],['epoch'],['batches',[1,1]]].map(([name,args])=>state(name,args)));
  requireValue(registry[0]===edition&&controller[0]===plan.controllerKeyHash&&limit[0]===BigInt(cap)&&issued[0]===8n&&epoch[0]===1n,'Unexpected final edition state');
  requireValue(batch.root===plan.root&&batch.count===8n&&batch.used===255n,'Opening or leaf consumption mismatch');
  const owners=await Promise.all(Array.from({length:count},(_,i)=>state('recipientOf',[i+1])));
  requireValue(owners.every(r=>r[0]===plan.recipient),'Impression recipient mismatch');
  const initialIssued=await state('issued',[],toQuantity(rows[0].blockNumber));
  requireValue(initialIssued[0]===0n,'Nonempty press at setup');
  for(const row of [rows[0],rows.at(-1)]){
    requireValue((await rpc('eth_getBlockByNumber',[toQuantity(row.blockNumber),false]))?.hash===row.blockHash,'State read crossed a reorganization');
  }
  const claimGas=rows.slice(2).reduce((sum,row)=>sum+row.gasUsed,0),recurringGas=rows[1].gasUsed+claimGas;
  return {schema:'strata.pq01.recurring-receipt/1',chainId,address:plan.address,edition,cap,
    controllerKeyHash:plan.controllerKeyHash,root:plan.root,signedDigest:plan.signedDigest,signaturesVerified:1,
    issued:count,usedMask:255,impressionIds:owners.map((_,i)=>i+1),recipient:plan.recipient,
    runtimeCodeHash,verifier,verifierRuntimeHash,transactions:rows,
    gas:{setup:rows[0].gasUsed,opening:rows[1].gasUsed,claimsTotal:claimGas,recurringTotal:recurringGas,
      recurringPerImpression:recurringGas/count,totalIncludingSetup:rows[0].gasUsed+recurringGas}};
}
