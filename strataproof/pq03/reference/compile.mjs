import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {keccak256} from 'ethers';
import solc from 'solc';

const compiler='0.8.28+commit.7893614a.Emscripten.clang';
assert.equal(solc.version(),compiler);
const read=file=>readFile(new URL(file,import.meta.url),'utf8');
const paths={
    'StatelessReference.sol':'StatelessReference.sol',
    'vendor/skale/MLDSA.sol':'vendor/skale/MLDSA.sol',
    'vendor/skale/IMLDSAVerifier.sol':'vendor/skale/IMLDSAVerifier.sol',
    '@openzeppelin/contracts/utils/introspection/IERC165.sol':'vendor/openzeppelin/IERC165.sol'
};
const settings={optimizer:{enabled:true,runs:200},viaIR:true,evmVersion:'cancun',
    metadata:{bytecodeHash:'none',appendCBOR:false},outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}};
const sources=Object.fromEntries(await Promise.all(Object.entries(paths).map(async ([name,location])=>[name,{content:await read(location)}])));
const cpp=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings})));
for(const issue of cpp.errors||[])if(issue.severity==='error')throw new Error(issue.formattedMessage);
const contract=cpp.contracts['StatelessReference.sol'].StatelessReference;
const bytecode='0x'+contract.evm.bytecode.object,runtime='0x'+contract.evm.deployedBytecode.object;
const sha=value=>createHash('sha256').update(value).digest('hex');
const artifact={schema:'strata.pq03.reference-artifact/1',contract:'StatelessReference',compiler,settings,
    upstream:{skale:'https://github.com/skalenetwork/mldsa-solidity/tree/088fee22dcacfc788fbf79bcc1b62daf4f26a5cf',openzeppelin:'https://github.com/OpenZeppelin/openzeppelin-contracts/tree/acd4ff74de833399287ed6b31b4debf6b2b35527'},
    sources:Object.fromEntries(Object.entries(sources).map(([name,source])=>[name,sha(source.content)])),abi:contract.abi,
    initCodeBytes:(bytecode.length-2)/2,runtimeBytes:(runtime.length-2)/2,runtimeKeccak256:keccak256(runtime),bytecode,runtime};
assert(artifact.runtimeBytes<=24576 && artifact.initCodeBytes<=49152);
await writeFile(new URL('./artifact.json',import.meta.url),JSON.stringify(artifact,null,2)+'\n');
console.log('Compiled',artifact.contract,artifact.runtimeKeccak256,artifact.runtimeBytes,'runtime bytes');
