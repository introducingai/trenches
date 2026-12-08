const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createRequire} = require('node:module');

const root = path.resolve(__dirname, '../../..');
const pressRequire = createRequire(path.join(root, 'pq01/press/package.json'));
const solc = pressRequire('solc');
const {keccak256} = pressRequire('ethers');
const compiler = '0.8.28+commit.7893614a.Emscripten.clang';
assert.equal(solc.version(), compiler);

const original = fs.readFileSync(path.join(root, 'pq01/press/FinitePress.sol'), 'utf8');
const name = 'pq01/adoption/contract/PreparedFinitePress.sol';
const source = fs.readFileSync(path.join(root, name), 'utf8');
// Edition and batch storage, event fields, Merkle/action digests, opening, issue,
// live windows and epoch revocation execute the original implementation verbatim.
const common = (text, start, end) => {
  const a = text.indexOf(start), b = text.indexOf(end, a);
  assert(a >= 0 && b > a);
  return text.slice(a, b);
};
assert.equal(common(original, '    bytes32 constant OPEN', '    constructor('),
             common(source, '    bytes32 constant OPEN', '    constructor('));
assert.equal(common(original, '    function leaf(', '    function _authenticate('),
             common(source, '    function leaf(', '    function _checkVerifierCode('));

const settings = {optimizer:{enabled:true,runs:200},viaIR:true,evmVersion:'shanghai',
  metadata:{bytecodeHash:'none'},
  outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}};
const result = JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{[name]:{content:source}},settings})));
for (const error of result.errors || []) if (error.severity === 'error') throw Error(error.formattedMessage);
const {abi,evm} = result.contracts[name].PreparedFinitePress;
const bytecode = '0x'+evm.bytecode.object;
const deployedBytecode = '0x'+evm.deployedBytecode.object;
const publicDeployments = JSON.parse(fs.readFileSync(path.join(root, 'pq03/prior-deploy/deployments.json'), 'utf8'));
for (const entry of publicDeployments.deployments) {
  assert(source.includes(entry.address), 'Incorrect dependency address: '+entry.role);
  assert(source.includes(entry.runtimeKeccak256), 'Incorrect dependency codehash: '+entry.role);
}
const artifact = {schema:'strata.pq01.prepared-finite-press/1',compiler,source:name,
  creationCodeHash:keccak256(bytecode),runtimeCodeHash:keccak256(deployedBytecode),bytecode,deployedBytecode,abi};
const canonical = JSON.stringify(artifact,null,2)+'\n';
const file = path.join(__dirname,'artifact.json');
if(process.argv.includes('--check')) assert.equal(fs.readFileSync(file,'utf8'),canonical);
else fs.writeFileSync(file,canonical);
console.log('PreparedFinitePress', artifact.creationCodeHash, artifact.runtimeCodeHash);
