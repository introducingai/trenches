// Replay two studio deployments and the public qualifying cases using read-only RPC calls.
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readOnlyRPC} from '../benchmark/rpc.mjs';
import {createMeter} from '../benchmark/meter.mjs';

const files=relative=>readFile(new URL(relative,import.meta.url),'utf8');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const endpoint=process.env.RH_TESTNET_RPC||'https://rpc.testnet.chain.robinhood.com';
const rpc=readOnlyRPC(endpoint);
async function transaction(method,hash) {
  assert(['eth_getTransactionByHash','eth_getTransactionReceipt'].includes(method));
  const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params:[hash]}),signal:AbortSignal.timeout(45000)});
  if(!response.ok)throw Error('Transaction lookup HTTP '+response.status);
  const data=await response.json();assert.equal(data.id,1);assert(data.result&&!data.error,'Transaction not available');return data.result;
}
const manifest=JSON.parse(await files('./deployments.json'));
const corpusBytes=await files('../corpus/vectors.json');
const vectors=JSON.parse(corpusBytes).cases;
assert.equal(manifest.chainId,46630);
assert.equal(BigInt(await rpc('eth_chainId',[])),46630n);
assert.equal(digest(corpusBytes),'d907198299623c174a578f2da4808f36d4c5471374226e14135434514bb77bb5');
assert.deepEqual(manifest.deployments.map(d=>d.role),['reference','optimized']);

const pinned=process.argv[2]||JSON.parse(await files('./public-preflight.json')).blockTag;
assert.match(pinned,/^0x[0-9a-f]+$/);
const block=await rpc('eth_getBlockByNumber',[pinned,false]);
assert.equal(block.number,pinned);
const meter=createMeter({rpc,blockTag:pinned});
const checked=[];
for(const d of manifest.deployments) {
  const artifact=JSON.parse(await files('../'+d.role+'/artifact.json'));
  const blockTag='0x'+d.blockNumber.toString(16);
  assert(BigInt(blockTag)<=BigInt(pinned));
  const [tx,r,creationBlock,runtimeAtDeploy,runtimeAtMeasurement]=await Promise.all([
    transaction('eth_getTransactionByHash',d.transactionHash),transaction('eth_getTransactionReceipt',d.transactionHash),
    rpc('eth_getBlockByNumber',[blockTag,false]),rpc('eth_getCode',[d.address,blockTag]),rpc('eth_getCode',[d.address,pinned])
  ]);
  assert.equal(r.status,'0x1');assert.equal(tx.to,null);assert.equal(BigInt(tx.value),0n);
  assert.equal(tx.from.toLowerCase(),d.payer.toLowerCase());
  assert.equal(Number(BigInt(tx.nonce)),d.nonce);assert.equal(tx.input,artifact.bytecode);
  assert.equal(r.transactionHash,d.transactionHash);assert.equal(r.blockHash,d.blockHash);assert.equal(creationBlock.hash,d.blockHash);
  assert(creationBlock.transactions.includes(d.transactionHash));assert.equal(r.contractAddress.toLowerCase(),d.address.toLowerCase());
  assert.equal(Number(BigInt(r.gasUsed)),d.gasUsed);assert.equal(BigInt(r.gasUsed)*BigInt(r.effectiveGasPrice),BigInt(d.feeWei));
  assert.equal(runtimeAtDeploy,artifact.runtime);assert.equal(runtimeAtMeasurement,runtimeAtDeploy);
  assert.equal(digest(Buffer.from(runtimeAtDeploy.slice(2),'hex')),d.runtimeSha256);
  assert.equal(digest(Buffer.from(tx.input.slice(2),'hex')),d.initCodeSha256);
  checked.push({role:d.role,name:d.role==='reference'?'Studio reference':'Studio SHAKE-256 port',address:d.address,runtimeSha256:d.runtimeSha256,keyMode:'stateless',rows:[]});
}

for(const vector of vectors) {
  await Promise.all(checked.map(async solver=>{
    const measured=await meter.measureCase({address:solver.address,keyMode:'stateless',case:vector});
    assert.equal(measured.valid,vector.expected,solver.role+' '+vector.id);
    assert.equal(measured.setupGas,0);assert(Number.isSafeInteger(measured.verificationGas)&&measured.verificationGas>0);
    solver.rows.push({id:vector.id,expected:vector.expected,valid:measured.valid,keySha256:measured.keySha256,setupGas:measured.setupGas,
      verificationGas:measured.verificationGas,innerStaticCallGas:measured.innerGas,amortizedGasPerVerification:measured.verificationGas+measured.setupGas/16});
  }));
}

for(const solver of checked) {
  const prints=solver.rows.filter(row=>row.id.startsWith('captionist-'));
  assert.equal(solver.rows.length,21);assert.equal(prints.length,6);
  const total=field=>prints.reduce((sum,r)=>sum+r[field],0);
  solver.publicCaseCount=21;solver.matchedVerdicts=21;
  solver.setupGasPerKey=0;solver.meanVerificationGas=total('verificationGas')/6;
  solver.adjustedGasPerVerification=total('amortizedGasPerVerification')/6;
  solver.captionistSummary={verifications:6,distinctKeys:new Set(prints.map(row=>row.keySha256)).size,
    totalVerificationGas:total('verificationGas'),meanVerificationGas:total('verificationGas')/6,
    setupGasPerKey:0,meanGasPerVerificationAt16:total('amortizedGasPerVerification')/6};
}
assert.equal((await rpc('eth_getBlockByNumber',[pinned,false])).hash,block.hash);
console.log(JSON.stringify({schema:'strata.pq03.studio-public-preflight/1',chainId:46630,blockTag:pinned,
  blockNumber:Number(BigInt(pinned)),blockHash:block.hash,method:'Read-only eth_simulateV1 transactions from a common canonical block. V is the simulated transaction gasUsed including calldata and the common meter. Inner STATICCALL gas is diagnostic. Neither creates a mined measurement transaction.',
  qualificationOnly:true,heldOutSignaturesDrawn:false,amortizationCount:16,corpusSha256:digest(corpusBytes),entries:checked},null,2));
