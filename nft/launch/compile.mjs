import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import solc from 'solc';
import {keccak256} from 'ethers';
import {compilerSettings} from '../scripts/compile.mjs';

const require=createRequire(import.meta.url);
const root=new URL('../',import.meta.url);
const source='launch/contracts/PublicTrenchesMint.sol';
const read=name=>readFileSync(name.startsWith('@openzeppelin/')?require.resolve(name):new URL(name,root),'utf8');
export function compileLaunch(){
  const input={language:'Solidity',sources:{[source]:{content:read(source)}},settings:{...compilerSettings,
    outputSelection:{[source]:{PublicTrenchesMint:['abi','evm.bytecode.object','evm.deployedBytecode.object']},
      'launch/contracts/TrenchesPngCatalogue.sol':{TrenchesPngCatalogue:['abi','evm.bytecode.object','evm.deployedBytecode.object']},
      'launch/contracts/TrenchDesk.sol':{TrenchDesk:['abi','evm.bytecode.object','evm.deployedBytecode.object']},
      'launch/contracts/TrenchesRevisions.sol':{TrenchesRevisions:['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}};
  const {contracts,errors}=JSON.parse(solc.compile(JSON.stringify(input),{import:name=>{
    try{return {contents:read(name)}}catch{return {error:'Unknown import '+name}}
  }}));
  for(const error of errors??[])if(error.severity==='error')throw Error(error.formattedMessage);
  const artifact=(file,name)=>{
    const out=contracts[file][name];
    const bytecode='0x'+out.evm.bytecode.object, runtime='0x'+out.evm.deployedBytecode.object;
    if((bytecode.length-2)/2>49152||(runtime.length-2)/2>24576)throw Error(name+' exceeds EVM bytecode limits');
    return {abi:out.abi,bytecode,runtime};
  };
  const press=artifact(source,'PublicTrenchesMint');
  const catalogue=artifact('launch/contracts/TrenchesPngCatalogue.sol','TrenchesPngCatalogue');
  const desk=artifact('launch/contracts/TrenchDesk.sol','TrenchDesk');
  const revisions=artifact('launch/contracts/TrenchesRevisions.sol','TrenchesRevisions');
  if(!read(source).includes('DESK_CODEHASH = '+keccak256(desk.runtime)+';')){
    throw Error('Review and update the pinned desk runtime hash: '+keccak256(desk.runtime));
  }
  if(!read('launch/contracts/TrenchesGround.sol').includes('CATALOGUE_CODEHASH = '+keccak256(catalogue.runtime)+';')){
    throw Error('Review and update the pinned catalogue runtime hash');
  }
  // Eight constructor slots, one dynamic length, and the largest rights document.
  if((press.bytecode.length-2)/2+9*32+2048>49152)throw Error('Press with maximum constructor arguments exceeds the initcode limit');
  return {press,catalogue,desk,revisions};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const out=compileLaunch();
  for(const [name,contract] of Object.entries(out))console.log(name,'init',(contract.bytecode.length-2)/2,'runtime',(contract.runtime.length-2)/2);
}
