const fs = require('node:fs');
const path = require('node:path');
const solc = require('solc');
const {keccak256} = require('ethers');
const name='FinitePress.sol';
const sources = {[name]:{content:fs.readFileSync(path.join(__dirname,name),'utf8')}};
const settings = {optimizer:{enabled:true,runs:200}, viaIR:true, evmVersion:'shanghai',
  metadata:{bytecodeHash:'none'},outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}};
const compiled = JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings})));
for(const err of compiled.errors || []) if(err.severity==='error') throw Error(err.formattedMessage);
const c=compiled.contracts[name].FinitePress;
const bytecode='0x'+c.evm.bytecode.object;
const deployedBytecode='0x'+c.evm.deployedBytecode.object;
const out={schema:'strata.pq01.finite-press-artifact/1',compiler:solc.version(),bytecode,deployedBytecode,
  creationCodeHash:keccak256(bytecode),runtimeCodeHash:keccak256(deployedBytecode),abi:c.abi};
fs.writeFileSync(path.join(__dirname,'artifact.json'),JSON.stringify(out)+'\n');
console.log('FinitePress creation',out.creationCodeHash,'runtime',out.runtimeCodeHash);
