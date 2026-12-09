// Simulate this candidate against an existing Robinhood block. No signer or send method.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ContractFactory, Interface, ZeroHash, getCreateAddress, keccak256, sha256, toQuantity, toUtf8Bytes} from 'ethers';
import {compileLaunch} from './compile.mjs';
import {registry,registryCode} from '../scripts/registry.mjs';

const endpoint=process.env.TRENCHES_TESTNET_RPC_URL || 'https://rpc.testnet.chain.robinhood.com';
const pinned=process.argv[2] ? toQuantity(BigInt(process.argv[2])) : 'latest';
const allowed=new Set(['eth_chainId','eth_getBlockByNumber','eth_getCode','eth_simulateV1']);
const actor='0x000000000000000000000000000000000000dEaD';
const load=path=>readFile(new URL(path,import.meta.url));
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
const [chainId,block]=await Promise.all([rpc('eth_chainId',[]),rpc('eth_getBlockByNumber',[pinned,false])]);
assert.equal(Number(chainId),46630);
const actualRegistry=await rpc('eth_getCode',[registry,block.number]);
assert.equal(keccak256(actualRegistry),keccak256(registryCode));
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
const deskAddress=getCreateAddress({from:actor,nonce:calls.length});
add('Deploy Trench account implementation',artifacts.desk.bytecode,1500000);
const revisionsAddress=getCreateAddress({from:actor,nonce:calls.length});
const revisionsCreation=await new ContractFactory(artifacts.revisions.abi,artifacts.revisions.bytecode).getDeployTransaction(actor);
add('Deploy revision book',revisionsCreation.data,1800000);
const pressAddress=getCreateAddress({from:actor,nonce:calls.length});
const closes=Number(block.timestamp)+3600, price=117n;
const rights=toUtf8Bytes('Nonbroadcast Robinhood preflight fixture; artist rights reserved.');
const creation=await new ContractFactory(artifacts.press.abi,artifacts.press.bytecode)
  .getDeployTransaction(catalogueAddress,rights,price,actor,closes,closes+86400,deskAddress,revisionsAddress);
const deployIndex=calls.length;
add('Deploy paired public mint',creation.data,12500000);
add('Reserve an ordinary seat',press.encodeFunctionData('reserve()'),500000,pressAddress,price);
add('Reserve with optional ML-DSA-65 key',press.encodeFunctionData('reserve(bytes)',[rawKey]),500000,pressAddress,price);
const commitmentIndex=calls.length;
add('Read ordinary reservation commitment',press.encodeFunctionData('reservedKeyCommitment',[1]),50000,pressAddress);
add('Read opted-in reservation commitment',press.encodeFunctionData('reservedKeyCommitment',[2]),50000,pressAddress);
add('Read capacity',press.encodeFunctionData('capacity'),50000,pressAddress);
add('Read paid seat count',press.encodeFunctionData('reserved'),50000,pressAddress);
add('Read account implementation',press.encodeFunctionData('implementation'),50000,pressAddress);
add('Read revision book',press.encodeFunctionData('revisionBook'),50000,pressAddress);
const simulation={blockStateCalls:[{
  stateOverrides:{[actor]:{nonce:'0x0',balance:toQuantity(10n**20n)}},calls
}],validation:false};
const [simulated]=await rpc('eth_simulateV1',[simulation,block.number]);
assert.equal(simulated.calls.length,calls.length);
for(const [index,result] of simulated.calls.entries()){
  assert.equal(Number(result.status),1,labels[index]+': '+JSON.stringify(result.error??{}));
}
const decoded=(name,index)=>press.decodeFunctionResult(name,simulated.calls[index].returnData)[0];
assert.equal(decoded('reservedKeyCommitment',commitmentIndex),ZeroHash);
assert.equal(decoded('reservedKeyCommitment',commitmentIndex+1),sha256(rawKey));
assert.equal(decoded('capacity',commitmentIndex+2),2n);
assert.equal(decoded('reserved',commitmentIndex+3),2n);
assert.equal(decoded('implementation',commitmentIndex+4),deskAddress);
assert.equal(decoded('revisionBook',commitmentIndex+5),revisionsAddress);
assert.equal((await rpc('eth_getBlockByNumber',[block.number,false])).hash,block.hash);
console.log(JSON.stringify({
  method:'eth_simulateV1',network:'Robinhood Chain Testnet',chainId:Number(chainId),
  baseBlock:Number(block.number),baseBlockHash:block.hash,baseTimestamp:Number(block.timestamp),
  scope:'Catalogue, both original Trench/Resident pairs, account implementation, revision book, mint creation and two paid reservations (ordinary and opted in) in simulated state.',
  deskRuntimeHash:keccak256(simulated.calls[deployIndex-2].returnData),
  broadcastTransactions:0,chainStatePersisted:false,registry,registryCodeHash:keccak256(actualRegistry),
  creationCodeHash:keccak256(creation.data),simulatedRuntimeHash:keccak256(simulated.calls[deployIndex].returnData),
  samplePublicKeySha256:sha256(rawKey),
  calls:simulated.calls.map((result,index)=>({action:labels[index],gasUsed:Number(result.gasUsed)}))
},null,2));
