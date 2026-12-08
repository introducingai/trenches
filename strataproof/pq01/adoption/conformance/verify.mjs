// Read-only reconstruction of the eleven actually mined Robinhood transactions.
import assert from 'node:assert/strict';
import {createHash,createPublicKey,verify} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {setTimeout as pause} from 'node:timers/promises';
const {AbiCoder,Interface,ZeroAddress,getAddress,getBytes,getCreateAddress,id,keccak256,sha256,toQuantity}=createRequire(new URL('../../press/package.json',import.meta.url))('ethers');
const json=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const cmd=process.argv.slice(2);assert(cmd.length===0||cmd.length===1,'Use [path-to-benchmark-json]');
const bench=cmd.length?JSON.parse(await readFile(cmd[0])):await json('../benchmark/robinhood.json');
const [artifact,components,deployments,legacy]=await Promise.all([json('../contract/artifact.json'),json('../../../pq03/zknox/artifact.json'),json('../../../pq03/prior-deploy/deployments.json'),json('../../recurring/robinhood-comparison.json')]);
const api=new Interface(artifact.abi),registry=new Interface(components.components.adapter.abi),coder=AbiCoder.defaultAbiCoder();
const adapter=getAddress(deployments.deployments.find(x=>x.role==='match-adapter').address);
const allowed=new Set(['eth_chainId','eth_getBlockByNumber','eth_getCode','eth_getTransactionByHash','eth_getTransactionReceipt','eth_call','eth_simulateV1']);
const url=process.env.RH_TESTNET_RPC||'https://rpc.testnet.chain.robinhood.com';let seq=0;
async function rpc(method,params=[]) {
  assert(allowed.has(method));
  for(let attempt=0;;attempt++) {
    const req=++seq;
    if(process.env.PQ01_REPLAY_TRACE)console.error(req,method,typeof params.at(-1)==='string'?params.at(-1).slice(0,66):'');
    try {
      const res=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:req,method,params}),signal:AbortSignal.timeout(45000)});
      if(!res.ok)throw Error('RPC HTTP '+res.status);
      const p=await res.json();assert.equal(p.id,req);
      if(p.error)throw Object.assign(Error(method+' '+p.error.message),{rpcData:p.error.data});
      assert(Object.hasOwn(p,'result'));return p.result;
    } catch(e){if(attempt>=2||!/429|HTTP 50|fetch failed|TimeoutError|timed out/i.test(e.message))throw e;await pause(750*(2**attempt));}
  }
}
await Promise.all([rpc('eth_chainId').then(n=>assert.equal(Number(n),46630)),Promise.resolve(assert.equal(bench.chainId,46630))]);
const steps=bench.transactions;assert.equal(steps.length,11);assert.equal(new Set(steps.map(s=>s.transactionHash)).size,11);
async function parallel3(items,run) {
  const out=[];for(let i=0;i<items.length;i+=3)out.push(...await Promise.all(items.slice(i,i+3).map(run)));
  return out;
}
const evidence=await parallel3(steps,async row=>{
  const hash=row.transactionHash;assert.match(hash,/^0x[0-9a-f]{64}$/);
  const [receipt,tx]=await Promise.all([rpc('eth_getTransactionReceipt',[hash]),rpc('eth_getTransactionByHash',[hash])]);
  assert.equal(receipt?.transactionHash,hash);assert.equal(receipt.status,'0x1');assert.equal(tx.hash,hash);assert.equal(tx.blockHash,receipt.blockHash);
  const block=await rpc('eth_getBlockByNumber',[receipt.blockNumber,false]);assert.equal(block.hash,receipt.blockHash);assert.equal(block.transactions[Number(receipt.transactionIndex)],hash);
  assert.equal(tx.transactionIndex,receipt.transactionIndex);
  assert.equal(getAddress(tx.from),getAddress(receipt.from));assert.equal(Number(receipt.gasUsed),Number(row.gasUsed));assert.equal(BigInt(tx.value),0n);if(tx.chainId!==undefined)assert.equal(Number(tx.chainId),46630);
  for(const log of receipt.logs){assert(!log.removed);assert.equal(log.blockHash,block.hash);assert.equal(log.transactionHash,hash);}
  return {step:row.step,tx,receipt,block};
});
for(let i=1;i<evidence.length;i++) {
  const prev=evidence[i-1],{tx,receipt}=evidence[i];
  assert(Number(receipt.blockNumber)>Number(prev.receipt.blockNumber)||(receipt.blockNumber===prev.receipt.blockNumber&&Number(receipt.transactionIndex)>Number(prev.receipt.transactionIndex)));
  assert.equal(BigInt(tx.nonce),BigInt(prev.tx.nonce)+1n);assert.equal(tx.from,prev.tx.from);
}
const setup=evidence.find(s=>s.step==='keySetup'),deployment=evidence.find(s=>s.step==='deployPress'),opening=evidence.find(s=>s.step==='open'),claims=evidence.filter(s=>s.step.startsWith('claim-'));
assert(setup&&deployment&&opening);assert.equal(claims.length,8);
assert.deepEqual(evidence.slice(2).map(s=>s.step),['open',...Array.from({length:8},(_,i)=>'claim-'+(i+1))]);
const payer=getAddress(setup.tx.from),press=getAddress(deployment.receipt.contractAddress);
assert.equal(press,getCreateAddress({from:payer,nonce:deployment.tx.nonce}));assert.equal(press,getAddress(bench.press));assert.equal(adapter,getAddress(bench.adapter));assert.equal(payer,getAddress(bench.payer));
assert.equal(deployment.tx.to,null);assert.equal(deployment.receipt.logs.length,0);assert.equal(deployment.tx.input.slice(0,artifact.bytecode.length),artifact.bytecode);
const ctor=deployment.tx.input.slice(artifact.bytecode.length);
const [edition,controller,cap]=coder.decode(['bytes32','bytes32','uint16'],'0x'+ctor);assert.equal(edition,id('strata.research.pq01.recurring-eight.v1'));assert.equal(cap,16n);
assert.equal(api.encodeDeploy([edition,controller,cap]).slice(2),ctor);
const setupCall=registry.parseTransaction({data:setup.tx.input});assert.equal(setupCall.name,'prepareKey');assert.equal(getAddress(setup.tx.to),adapter);
const [pk]=setupCall.args;assert.equal(getBytes(pk).length,1952);assert.equal(registry.encodeFunctionData('prepareKey',[pk]),setup.tx.input);
const handle=sha256(pk);assert.equal(controller,keccak256(pk));
assert(Number(opening.block.number)>Number(deployment.block.number)&&Number(opening.block.number)>Number(setup.block.number));
for(const s of [opening,...claims]){assert.equal(getAddress(s.tx.to),press);assert.equal(s.receipt.logs.length,1);assert.equal(getAddress(s.receipt.logs[0].address),press);}
const [h,openingPK,sig]=api.decodeFunctionData('open',opening.tx.input);assert.equal(openingPK,pk);assert.equal(getBytes(sig).length,3309);assert.equal(h.epoch,1n);assert.equal(h.nonce,1n);assert.equal(h.count,8n);assert(h.expiresAt>h.validAfter&&h.expiresAt-h.validAfter<=7n*86400n);
assert.equal(api.encodeFunctionData('open',[h.toArray(),pk,sig]),opening.tx.input);
const release=id('strata.pq01.expiring-press.zknox.v2');
const types=['bytes32','bytes32','uint256','address','bytes32','bytes32','uint16','tuple(uint64,uint64,uint48,uint48,uint8,bytes32)'];
const openingDigest=header=>keccak256(coder.encode(types,[id('StrataPressOpenV1'),release,46630,press,edition,controller,cap,header]));
const digest=openingDigest(h.toArray());
const key=createPublicKey({key:Buffer.concat([Buffer.from('308207b2300b0609608648016503040312038207a100','hex'),Buffer.from(getBytes(pk))]),format:'der',type:'spki'});
assert(verify(null,Buffer.from(getBytes(digest)),key,Buffer.from(getBytes(sig))));
const opened=api.parseLog(opening.receipt.logs[0]);assert.equal(opened.name,'Opened');assert.deepEqual(opened.args.toArray(),[1n,1n,h.root,digest,h.validAfter,h.expiresAt,8n]);
const leaf=(index,num,recipient)=>keccak256(coder.encode(['bytes32','uint8','uint16','address'],[id('StrataPressIssueV1'),index,num,recipient]));
const node=(left,right)=>keccak256(coder.encode(['bytes32','bytes32','bytes32'],[id('StrataPressNodeV1'),left,right]));
for(const [i,c] of claims.entries()){
  const [e,n,index,num,recipient,path]=api.decodeFunctionData('issue',c.tx.input);assert.equal(e,1n);assert.equal(n,1n);assert.equal(index,BigInt(i));assert.equal(num,BigInt(i+1));assert.equal(recipient,payer);assert.equal(path.length,3);
  let v=leaf(index,num,recipient),at=index;for(const sibling of path){v=(at&1n)?node(sibling,v):node(v,sibling);at>>=1n;}
  assert.equal(v,h.root);assert.equal(api.encodeFunctionData('issue',[e,n,index,num,recipient,path]),c.tx.input);
  const evt=api.parseLog(c.receipt.logs[0]);assert.equal(evt.name,'Impression');assert.deepEqual(evt.args.toArray(),[e,n,num,index,recipient]);assert(BigInt(c.block.timestamp)>=h.validAfter&&BigInt(c.block.timestamp)<h.expiresAt);
}
assert(BigInt(opening.block.timestamp)>=h.validAfter&&BigInt(opening.block.timestamp)<h.expiresAt);
const final=claims.at(-1);const pin=block=>({blockHash:block.hash,requireCanonical:true});
async function view(to,iface,method,args,tag){const data=iface.encodeFunctionData(method,args);return iface.decodeFunctionResult(method,await rpc('eth_call',[{from:payer,to,data},tag]));}
const beforeSetup=await rpc('eth_getBlockByNumber',[toQuantity(BigInt(setup.block.number)-1n),false]);assert.equal(beforeSetup.hash,setup.block.parentHash);
const afterSetup=pin(setup.block),before=pin(beforeSetup),last=pin(final.block);
const kargs=[handle,digest,sig];
assert.equal((await view(adapter,registry,'verifyPrepared',kargs,before))[0],false,'Key was already prepared');
assert.equal((await view(adapter,registry,'verifyPrepared',kargs,afterSetup))[0],true,'Prepared key does not verify the batch');
assert.equal((await view(press,api,'issued',[],pin(deployment.block)))[0],0n);
assert.equal((await view(press,api,'issued',[],pin(opening.block)))[0],0n);
const [issued,storedCap,storedKey,actualEdition,actualRelease,epoch,batch,registered]=await Promise.all([
  ['issued',[]],['cap',[]],['controllerKeyHash',[]],['edition',[]],['RELEASE',[]],['epoch',[]],['batches',[1,1]],['VERIFIER',[]]
].map(([name,args])=>view(press,api,name,args,last)));
assert.equal(issued[0],8n);assert.equal(storedCap[0],16n);assert.equal(storedKey[0],controller);assert.equal(actualEdition[0],edition);assert.equal(actualRelease[0],release);assert.equal(epoch[0],1n);assert.equal(batch.root,h.root);assert.equal(batch.count,8n);assert.equal(batch.used,255n);assert.equal(registered[0],adapter);
const ownership=await Promise.all(Array.from({length:8},(_,i)=>view(press,api,'recipientOf',[i+1],last)));
assert(ownership.every(r=>r[0]===payer));
assert.equal(keccak256(await rpc('eth_getCode',[press,last])),artifact.runtimeCodeHash);
for(const c of deployments.deployments){const runtime=await rpc('eth_getCode',[c.address,last]);assert.equal(keccak256(runtime),c.runtimeKeccak256);assert.equal(sha256(runtime).slice(2),c.runtimeSha256);}
const readOnlyRefusals=[];
async function rejects(name,data,block,expected){
  await assert.rejects(()=>rpc('eth_call',[{from:payer,to:press,data},pin(block)]),e=>{
    assert.equal(e.rpcData?.slice(0,10),'0x08c379a0',e.message);
    assert.equal(coder.decode(['string'],'0x'+e.rpcData.slice(10))[0],expected);return true;
  });readOnlyRefusals.push({case:name,reason:expected,block:Number(block.number),blockHash:block.hash});
}
await rejects('open authorization cannot repeat',opening.tx.input,final.block,'nonce used');
await rejects('spent claim cannot repeat',claims[0].tx.input,final.block,'claimed');
const [e,n,i,num,recipient,proof]=api.decodeFunctionData('issue',claims[0].tx.input);
await rejects('redirected recipient',api.encodeFunctionData('issue',[e,n,i,num,press,proof]),opening.block,'membership');
await rejects('out-of-range number with an unspent position',api.encodeFunctionData('issue',[e,n,i,17,payer,proof]),opening.block,'impression');
const control=await json('./expired-cap17.json');
assert.equal(control.chainId,46630);assert.equal(control.press,press);assert.equal(control.anchor.blockHash,final.block.hash);assert.equal(control.anchor.blockNumber,Number(final.block.number));assert.equal(control.anchor.timestamp,Number(final.block.timestamp));
const proposed=control.header,claim=control.claim;
assert.deepEqual([claim.epoch,claim.index,claim.number,claim.recipient,claim.path],[1,0,17,payer,[]]);
assert.equal(proposed.epoch,1);assert.equal(BigInt(proposed.nonce),2n**64n-1n);assert.equal(claim.nonce,proposed.nonce);
assert.equal(proposed.count,1);assert.equal(proposed.root,leaf(0,17,payer));assert.equal(control.simulatedTimestamp,control.anchor.timestamp+1);
assert(control.disclosedAfterChainTimestamp>=proposed.expiresAt&&proposed.validAfter<=control.simulatedTimestamp&&control.simulatedTimestamp<proposed.expiresAt);
assert(Number((await rpc('eth_getBlockByNumber',['latest',false])).timestamp)>=proposed.expiresAt);
const auxDigest=openingDigest([proposed.epoch,proposed.nonce,proposed.validAfter,proposed.expiresAt,1,proposed.root]);
assert.equal(auxDigest,control.digest);assert(verify(null,Buffer.from(getBytes(auxDigest)),key,Buffer.from(getBytes(control.signature))));
const [beforeCount,emptyRoot]=await Promise.all([view(press,api,'issued',[],last),view(press,api,'batches',[1,proposed.nonce],last)]);
assert.equal(beforeCount[0],8n);assert.equal(emptyRoot.count,0n);
const simulationCalls=[
  api.encodeFunctionData('open',[proposed,pk,control.signature]),
  api.encodeFunctionData('issue',[1,proposed.nonce,0,17,payer,[]]),
  api.encodeFunctionData('issued'),api.encodeFunctionData('batches',[1,proposed.nonce]),api.encodeFunctionData('recipientOf',[17])
].map(data=>({to:press,from:payer,data,gas:'0x1c9c380'}));
const [simulation]=await rpc('eth_simulateV1',[{validation:false,blockStateCalls:[{blockOverrides:{time:toQuantity(control.simulatedTimestamp)},calls:simulationCalls}]},final.block.number]);
assert.equal(Number(simulation.timestamp),control.simulatedTimestamp);const [ok,refused,counter,freshRoot,recipient17]=simulation.calls;
assert.equal(ok.status,'0x1');assert.equal(ok.logs.length,1);assert.equal(getAddress(ok.logs[0].address),press);
assert.deepEqual(api.parseLog(ok.logs[0]).args.toArray(),[1n,BigInt(proposed.nonce),proposed.root,auxDigest,BigInt(proposed.validAfter),BigInt(proposed.expiresAt),1n]);
assert.equal(refused.status,'0x0');assert.equal(refused.logs.length,0);assert.equal(refused.error.data.slice(0,10),'0x08c379a0');assert.equal(coder.decode(['string'],'0x'+refused.error.data.slice(10))[0],'impression');
for(const result of [counter,freshRoot,recipient17])assert.equal(result.status,'0x1');
assert.equal(api.decodeFunctionResult('issued',counter.returnData)[0],8n);const syntheticBatch=api.decodeFunctionResult('batches',freshRoot.returnData);
assert.equal(syntheticBatch.root,proposed.root);assert.equal(syntheticBatch.count,1n);assert.equal(syntheticBatch.used,0n);assert.equal(api.decodeFunctionResult('recipientOf',recipient17.returnData)[0],ZeroAddress);
const signedCapControl={method:'eth_simulateV1',mined:false,anchorBlock:Number(final.block.number),anchorHash:final.block.hash,
  simulatedTimestamp:control.simulatedTimestamp,requestNumber:17,cap:16,validControllerAuthorization:true,signedLeafIncluded:true,
  freshBatchOpenSucceeded:true,unspentLeafBeforeClaim:true,issueReverted:'impression',issuedAfter:8,usedMaskAfter:0,recipientAfter:ZeroAddress};
const fees=evidence.map(({step,tx,receipt,block})=>({step,transactionHash:tx.hash,blockNumber:Number(block.number),blockHash:block.hash,transactionIndex:Number(receipt.transactionIndex),gasUsed:Number(receipt.gasUsed)}));
const claimsGas=claims.reduce((s,c)=>s+Number(c.receipt.gasUsed),0);const openGas=Number(opening.receipt.gasUsed),setupGas=Number(setup.receipt.gasUsed);
const original=await rpc('eth_getTransactionReceipt',[legacy.open.transactionHash]);assert.equal(original.blockHash,legacy.open.blockHash);assert.equal(Number(original.gasUsed),14213890);
assert.equal((await rpc('eth_getBlockByNumber',[toQuantity(original.blockNumber),false])).hash,original.blockHash);
await parallel3([beforeSetup,...evidence.map(s=>s.block)],async snap=>assert.equal((await rpc('eth_getBlockByNumber',[snap.number,false])).hash,snap.hash));
console.log(JSON.stringify({schema:'strata.pq01.adoption.chain-replay/1',venue:'Robinhood Chain Testnet',chainId:46630,passed:true,
  press,pressRuntimeKeccak256:artifact.runtimeCodeHash,adapter,release,controllerKeyHash:controller,rawKeySha256:handle,edition,cap:16,issued:8,
  impressionIds:ownership.map((_,i)=>i+1),recipient:payer,epoch:1,spentMask:255,openedRoot:h.root,openingDigest:digest,
  originalDeploymentBlock:Number(deployment.block.number),keySetupTransition:{before:false,after:true,checkedWith:'Mined opening signature at canonical parent block and key setup block'},
  signatureIndependentCheck:'ML-DSA-65 / Node OpenSSL, on digest reconstructed from mined calldata',
  transactions:fees,readOnlyRefusals,signedCapControl,gas:{keySetup:setupGas,deployPress:Number(deployment.receipt.gasUsed),open:openGas,claims:claimsGas,totalForPreparedKey:openGas+claimsGas,totalForFirstKeyExcludingPressDeployment:setupGas+openGas+claimsGas},
  sourceBenchmarkSha256:createHash('sha256').update(await readFile(cmd[0]||new URL('../benchmark/robinhood.json',import.meta.url))).digest('hex')},null,2));
