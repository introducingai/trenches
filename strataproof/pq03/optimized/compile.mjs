import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {keccak256} from 'ethers';
import solc from 'solc';
import {scalarLibrary} from './scalar-round.mjs';

const read=p=>readFile(new URL(p,import.meta.url),'utf8');
const sha=data=>createHash('sha256').update(data).digest('hex');
const upstream=JSON.parse(await read('../reference/artifact.json'));
assert.equal(solc.version(),upstream.compiler);
const pathMap={
    'vendor/skale/MLDSA.sol':'../reference/vendor/skale/MLDSA.sol',
    'vendor/skale/IMLDSAVerifier.sol':'../reference/vendor/skale/IMLDSAVerifier.sol',
    '@openzeppelin/contracts/utils/introspection/IERC165.sol':'../reference/vendor/openzeppelin/IERC165.sol'
};
const sources={'StudioShake65.sol':{content:await read('StudioShake65.sol')},'vendor/skale/ScalarShake.sol':{content:scalarLibrary()},
    'vendor/skale/ShakeAbsorb.sol':{content:await read('ShakeAbsorb.sol')}};
for (const [name,p] of Object.entries(pathMap)) {
    let content=await read(p);
    assert.equal(sha(content),upstream.sources[name],name);
    if(name==='vendor/skale/MLDSA.sol'){
        const edit=(from,to)=>{
            assert.equal(content.split(from).length,2,'Pinned SHAKE call-site changed');
            content=content.replace(from,to);
        };
        edit('import {ParamSet,','import {ScalarShake} from "./ScalarShake.sol";\nimport {ShakeAbsorb} from "./ShakeAbsorb.sol";\nimport {ParamSet,');
        edit('_absorbToFinal(ks, src, len, rate);\n        keccakF(ks);',
             '_absorbToFinal(ks, src, len, rate);\n        ScalarShake.permute(ks);');
        edit('_xorBlock(ks, src, rate, 0);\n            keccakF(ks);',
             'ShakeAbsorb.xorRate(ks, src);\n            ScalarShake.permute(ks);');
        edit('_xorBlock(ks, _padLast(ks, src, len, rate), rate, 0);','ShakeAbsorb.xorRate(ks, _padLast(ks, src, len, rate));');
    }
    sources[name]={content};
}
const settings=upstream.settings;
const out=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings})));
for(const issue of out.errors??[])if(issue.severity==='error')throw Error(issue.formattedMessage);
const c=out.contracts['StudioShake65.sol'].StudioShake65;
const bytecode='0x'+c.evm.bytecode.object, runtime='0x'+c.evm.deployedBytecode.object;
const artifact={schema:'strata.pq03.optimized-artifact/1',contract:'StudioShake65',compiler:solc.version(),settings,
    upstream:{...upstream.upstream,zknox:'https://github.com/ZKNoxHQ/ETHDILITHIUM/tree/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046',fireblocks:'https://github.com/fireblocks-labs/evm-ml-dsa-verifier/tree/cca262b537a5ac2ee55efb427e5c61de0308e566'},sources:Object.fromEntries(Object.entries(sources).map(([name,s])=>[name,sha(s.content)])),
    abi:c.abi,initCodeBytes:(bytecode.length-2)/2,runtimeBytes:(runtime.length-2)/2,
    runtimeKeccak256:keccak256(runtime),runtimeSha256:sha(Buffer.from(runtime.slice(2),'hex')),bytecode,runtime};
assert(artifact.runtimeBytes<=24576&&artifact.initCodeBytes<=49152);
await writeFile(new URL('artifact.json',import.meta.url),JSON.stringify(artifact,null,2)+'\n');
console.log(artifact.contract, artifact.runtimeBytes, artifact.runtimeSha256);
