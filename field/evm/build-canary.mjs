import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import solc from 'solc';
import {ContractFactory,Interface,keccak256} from 'ethers';
import {catalogueParts,trenchPlate,residentPlate} from '../web/pair-profile.mjs';
const require=createRequire(import.meta.url);
const sources=Object.fromEntries(['MarketplaceCanary.sol','PairRenderer.sol'].map(f=>[f,{content:readFileSync(new URL(f,import.meta.url),'utf8')}]));
const out=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{viaIR:true,optimizer:{enabled:true,runs:200},evmVersion:'shanghai',
  outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}}),{import:p=>({contents:readFileSync(require.resolve(p),'utf8')})}));
assert.deepEqual((out.errors??[]).filter(e=>e.severity==='error'),[]);
const compiled=out.contracts['MarketplaceCanary.sol'],artifact=compiled.MarketplaceCanary,factory=new ContractFactory(artifact.abi,artifact.evm.bytecode.object);
const args=[...catalogueParts(trenchPlate(1,2)),...catalogueParts(residentPlate(1))];
const {data}=await factory.getDeployTransaction(...args);
const file={chainId:4663,deploy:data,keccak256:keccak256(data),bytes:(data.length-2)/2,
  selectors:Object.fromEntries(['trench','resident','mark'].map(n=>[n,factory.interface.getFunction(n).selector]))};
assert.ok(file.bytes<=49152);
for(const obj of [compiled.CanaryItem,artifact,out.contracts['PairRenderer.sol'].PairRenderer])assert.ok(obj.evm.deployedBytecode.object.length/2<=24576);
file.selectors.marked=new Interface(compiled.CanaryItem.abi).getFunction('marked').selector;
writeFileSync(new URL('../web/canary-package.json',import.meta.url),JSON.stringify(file)+'\n');
console.log('Robinhood canary initcode:',file.bytes,'bytes. Hash:',file.keccak256);
