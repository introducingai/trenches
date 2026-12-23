const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createRequire} = require('node:module');

const projectRequire = createRequire(path.resolve(__dirname, '../../press/package.json'));
const solc = projectRequire('solc');
const {keccak256} = projectRequire('ethers');
const baseFile = 'pq01/press/FinitePress.sol';
const setupFile = 'pq01/recurring/contracts/RecurringPressSetup.sol';
const sourceRoot = path.resolve(__dirname, '../../..');
const sources = Object.fromEntries([baseFile,setupFile].map(name =>
  [name,{content:fs.readFileSync(path.join(sourceRoot,name),'utf8')}]));
const reference = JSON.parse(fs.readFileSync(path.join(sourceRoot,'pq01/press/artifact.json'),'utf8'));
const settings = {
  optimizer:{enabled:true,runs:200},viaIR:true,evmVersion:'shanghai',metadata:{bytecodeHash:'none'},
  outputSelection:{'*':{'*':['abi','storageLayout','evm.bytecode.object','evm.deployedBytecode.object']}}
};
const result = JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings})));
for (const error of result.errors || []) if (error.severity==='error') throw Error(error.formattedMessage);
const tested = result.contracts[baseFile].FinitePress;
const setup = result.contracts[setupFile].RecurringPressSetup;
const fields = layout=>layout.storage.map(({label,slot,offset,type})=>({label,slot,offset,type}));
const prefix = fields(setup.storageLayout);
assert.deepEqual(prefix,fields(tested.storageLayout).slice(0,prefix.length));
const bytecode = '0x'+setup.evm.bytecode.object;
const runtime = '0x'+tested.evm.deployedBytecode.object;
assert.equal(runtime,reference.deployedBytecode,'Different runtime from the public two-print trial');
assert.equal(keccak256(runtime),'0x295295c89155f3829deabdf58e75b5af2af7db537e063077883486ee02d48fdb');
assert.equal(solc.version(),reference.compiler);
const artifact = {
  schema:'strata.recurring-press-setup/1',compiler:solc.version(),bytecode,
  creationCodeHash:keccak256(bytecode),runtimeCodeHash:reference.runtimeCodeHash,
  storageLayout:prefix,
  abi:[...setup.abi.filter(entry=>entry.type==='constructor'),...tested.abi.filter(entry=>entry.type!=='constructor')]
};
fs.writeFileSync(path.join(__dirname,'artifact.json'),JSON.stringify(artifact)+'\n');
console.log('Setup',artifact.creationCodeHash,'deployed FinitePress runtime',artifact.runtimeCodeHash);
