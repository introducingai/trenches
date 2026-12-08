// Run: node replay-fee-sample.mjs mainnet|testnet /path/to/reviewed/trenches /path/to/output/directory
// Simulate this candidate against an existing Robinhood block. No signer or send method.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const source=pathToFileURL(resolve(process.argv[3]||'.','nft/launch/compile.mjs'));
const requireAtSource=createRequire(source);
const {ContractFactory,Interface,ZeroHash,getCreateAddress,keccak256,sha256,toQuantity,toUtf8Bytes}=requireAtSource('ethers');
const {compileLaunch}=await import(source);
const {registry,registryCode}=await import(new URL('../scripts/registry.mjs',source));


const net=process.argv[2];assert(['mainnet','testnet'].includes(net));
const endpoint='https://rpc.'+net+'.chain.robinhood.com';
const requestedBlock=process.argv[5];
const allowed=new Set(['eth_chainId','eth_getBlockByNumber','eth_getCode','eth_simulateV1','eth_feeHistory','eth_gasPrice','eth_maxPriorityFeePerGas']);
const actor='0x000000000000000000000000000000000000dEaD';
const load=path=>readFile(new URL(path,source));
async function rpc(method,params) {
  assert(allowed.has(method));
  const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(60000)});
  assert(response.ok,'RPC HTTP '+response.status);
  const result=await response.json();
  if(result.error)throw Error(method+': '+result.error.message);
  return result.result;
}

const artifacts=compileLaunch();
const manifest=JSON.parse(await load('./art/manifest.json'));
const rawKey=await load('../test/fixtures/ml-dsa-65-example.pub');
assert.equal(rawKey.length,1952);
const [chainId,latest]=await Promise.all([rpc('eth_chainId',[]),rpc('eth_getBlockByNumber',['latest',false])]);
// Slightly lag mainnet to avoid asking a load-balanced RPC peer for a header it has not seen.
const blockNumber=requestedBlock?BigInt(requestedBlock):BigInt(latest.number)-(net==='mainnet'?128n:0n);
const block=await rpc('eth_getBlockByNumber',[toQuantity(blockNumber),false]);
assert(block&&BigInt(block.number)===blockNumber,'Pinned block unavailable');
assert.equal(Number(chainId),net==='mainnet'?4663:46630);
const actualRegistry=await rpc('eth_getCode',[registry,block.number]);
assert.equal(keccak256(actualRegistry),keccak256(registryCode),'Unexpected ERC-6551 registry');
const catalogue=new Interface(artifacts.catalogue.abi);
const press=new Interface(artifacts.press.abi);
const catalogueAddress=getCreateAddress({from:actor,nonce:0});
const calls=[],labels=[];
function add(label,data,gas,to,value) {
  labels.push(label);
  calls.push({from:actor,input:data,gas:toQuantity(gas),...(to&&{to}),...(value&&{value:toQuantity(value)})});
}
add('Deploy artwork catalogue',artifacts.catalogue.bytecode,1800000);
for(const [index,sample] of manifest.samples.entries()){
  const bytes=await load('./art/'+sample.file);
  assert.equal(sha256(bytes),'0x'+sample.pngSha256);
  const page=getCreateAddress({from:catalogueAddress,nonce:index+1});
  add('Store '+sample.file,catalogue.encodeFunctionData('addPage',[bytes]),350000+bytes.length*240,catalogueAddress);
  add('Register '+sample.file,catalogue.encodeFunctionData('addDesign',[
    sample.kind==='trench'?0:1,sample.design,[page]
  ]),450000,catalogueAddress);
}
add('Seal catalogue',catalogue.encodeFunctionData('seal'),160000,catalogueAddress);
const pressAddress=getCreateAddress({from:actor,nonce:calls.length});
const closes=Number(block.timestamp)+3600, price=117n;
const rights=toUtf8Bytes('Nonbroadcast Robinhood preflight fixture; artist rights reserved.');
const creation=await new ContractFactory(artifacts.press.abi,artifacts.press.bytecode)
  .getDeployTransaction(catalogueAddress,rights,price,actor,closes,closes+86400);
add('Deploy paired public mint',creation.data,12500000);
add('Reserve an ordinary seat',press.encodeFunctionData('reserve()'),500000,pressAddress,price);
add('Reserve with optional ML-DSA-65 key',press.encodeFunctionData('reserve(bytes)',[rawKey]),500000,pressAddress,price);
const commitmentIndex=calls.length;
add('Read ordinary reservation commitment',press.encodeFunctionData('reservedKeyCommitment',[1]),50000,pressAddress);
add('Read opted-in reservation commitment',press.encodeFunctionData('reservedKeyCommitment',[2]),50000,pressAddress);
add('Read capacity',press.encodeFunctionData('capacity'),50000,pressAddress);
add('Read paid seat count',press.encodeFunctionData('reserved'),50000,pressAddress);
const simulation={blockStateCalls:[{
  stateOverrides:{[actor]:{nonce:'0x0',balance:toQuantity(10n**20n)}},calls
}],validation:false};
const out=resolve(process.argv[4]||'.')+'/';
await mkdir(out,{recursive:true});
await writeFile(out+net+'-inputs.json',JSON.stringify({calls,labels,block:{number:block.number,hash:block.hash,timestamp:block.timestamp,baseFee:block.baseFeePerGas},chainId,registryHash:keccak256(actualRegistry),catalogueAddress,pressAddress}));
const node=new Interface(['function gasEstimateL1Component(address to,bool contractCreation,bytes data) returns(uint64 gasEstimateForL1,uint256 baseFee,uint256 l1BaseFeeEstimate)',
'function gasEstimateComponents(address to,bool contractCreation,bytes data) returns(uint64 gasEstimate,uint64 gasEstimateForL1,uint256 baseFee,uint256 l1BaseFeeEstimate)']);
const address='0x00000000000000000000000000000000000000c8';
const comptx=(name,c)=>({from:actor,to:address,data:node.encodeFunctionData(name,[c.to||'0x0000000000000000000000000000000000000000',!c.to,c.input])});
const callsToProbe=calls.slice(0,13);
const batch=callsToProbe.map((c,i)=>({jsonrpc:'2.0',id:i,method:'eth_call',params:[comptx('gasEstimateL1Component',c),block.number]}));
batch.push({jsonrpc:'2.0',id:40,method:'eth_call',params:[comptx('gasEstimateComponents',calls[0]),block.number]});
const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(batch),signal:AbortSignal.timeout(45000)});
assert(response.ok,'NodeInterface returned HTTP '+response.status);
const fromChain=await response.json();
assert.equal(fromChain.length,batch.length,'Incomplete RPC batch');
assert.deepEqual(fromChain.map(row=>row.id).sort((a,b)=>a-b),batch.map(row=>row.id));
const fees=fromChain.map(row=>{
  if(row.error)throw Error('NodeInterface '+row.id+': '+row.error.message);
  const method=row.id===40?'gasEstimateComponents':'gasEstimateL1Component';
  const result=node.decodeFunctionResult(method,row.result);
  return {id:row.id,action:row.id===40?'catalogue all-in':labels[row.id],components:Array.from(result).map(String)};
});
await writeFile(out+net+'-posting.json',JSON.stringify({block:{number:block.number,hash:block.hash,timestamp:block.timestamp,baseFee:block.baseFeePerGas},fees},null,2));

const [simulated]=await rpc('eth_simulateV1',[simulation,block.number]);
await writeFile(out+net+'-evm-sample.json',JSON.stringify({block:{number:block.number,hash:block.hash,timestamp:block.timestamp,baseFee:block.baseFeePerGas},items:simulated.calls.map((c,i)=>({action:labels[i],dataBytes:(calls[i].input.length-2)/2,status:c.status,gasUsed:c.gasUsed,error:c.error}))},null,2));
assert.equal(simulated.calls.length,calls.length);
for(const [index,result] of simulated.calls.entries()){
  assert.equal(Number(result.status),1,labels[index]+': '+JSON.stringify(result.error??{}));
}
const decoded=(name,index)=>press.decodeFunctionResult(name,simulated.calls[index].returnData)[0];
assert.equal(decoded('reservedKeyCommitment',commitmentIndex),ZeroHash);
assert.equal(decoded('reservedKeyCommitment',commitmentIndex+1),sha256(rawKey));
assert.equal(decoded('capacity',commitmentIndex+2),2n);
assert.equal(decoded('reserved',commitmentIndex+3),2n);
assert.equal((await rpc('eth_getBlockByNumber',[block.number,false])).hash,block.hash);
// These three calls are current RPC quotes and recent history, not parameters of the historical simulation.
const [gasPrice,priority,history]=await Promise.all([
  rpc('eth_gasPrice',[]),rpc('eth_maxPriorityFeePerGas',[]),rpc('eth_feeHistory',['0x20','latest',[10,50,90]])
]);
await writeFile(out+net+'-fee-history.json',JSON.stringify({gasPrice,priority,history},null,2));
console.log('Verified',net,'chain',Number(chainId),'block',Number(block.number),block.hash);
console.log('Simulated',calls.length,'calls. No transactions were broadcast. Output:',out);
