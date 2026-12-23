const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const solc = require(process.env.SOLC_MODULE || 'solc');

process.chdir(__dirname);
assert.equal(solc.version(), '0.8.30+commit.73712a01.Emscripten.clang');
function compile(unit, contract, file) {
  const input = {
    language: 'Solidity', sources: {[unit]: {content: fs.readFileSync(file,'utf8')}},
    settings: {optimizer:{enabled:true,runs:1000000},viaIR:true,evmVersion:'osaka',
      outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object','evm.deployedBytecode.immutableReferences']}}}
  };
  const output = JSON.parse(solc.compile(JSON.stringify(input), {import(location) {
    return {contents:fs.readFileSync(path.join('vendor',location),'utf8')};
  }}));
  const errors = (output.errors || []).filter(e => e.severity === 'error');
  assert.equal(errors.length, 0, errors.map(e=>e.formattedMessage).join('\n'));
  const {abi,evm} = output.contracts[unit][contract];
  assert(evm.deployedBytecode.object.length / 2 <= 24576);
  return {abi,bytecode:'0x'+evm.bytecode.object,runtimeTemplate:'0x'+evm.deployedBytecode.object,
    immutableReferences:evm.deployedBytecode.immutableReferences};
}
const upstreamUnit = 'src/ZKNOX_dilithium65.sol';
const runtime = fs.readFileSync('vendor/f1600_170.hex','utf8').trim();
const components = {
  helper:{abi:[],bytecode:'0x61'+(runtime.length/2).toString(16).padStart(4,'0')+'8061000b5f395ff3'+runtime,runtimeTemplate:'0x'+runtime,immutableReferences:{}},
  verifier:compile(upstreamUnit,'ZKNOX_dilithium65',path.join('vendor',upstreamUnit)),
  adapter:compile('PriorArt65.sol','PriorArt65','PriorArt65.sol')
};
const artifact = {compiler:solc.version(),evmVersion:'osaka',optimizerRuns:1000000,viaIR:true,components};
const result = JSON.stringify(artifact,null,2)+'\n';
if (process.argv.includes('--check')) assert.equal(fs.readFileSync('artifact.json','utf8'), result);
else fs.writeFileSync('artifact.json',result);
console.log(Object.entries(components).map(([role,c])=>[role, (c.runtimeTemplate.length-2)/2,
  crypto.createHash('sha256').update(Buffer.from(c.bytecode.slice(2),'hex')).digest('hex')]));
