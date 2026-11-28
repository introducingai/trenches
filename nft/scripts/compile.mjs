import fs from 'node:fs';
import {createRequire} from 'node:module';
import solc from 'solc';
const require=createRequire(import.meta.url);
const root=new URL('../contracts/',import.meta.url);

export const compilerSettings={
  viaIR:true,optimizer:{enabled:true,runs:200},evmVersion:'shanghai',metadata:{bytecodeHash:'none'}
};
export const releaseEntries=['FieldWitnesses','RecipePressV2','StrataTextPair'];

function compileSources(files){
  const inputs=new Map();
  const load=name=>{
    const file=name.startsWith('@openzeppelin/')?require.resolve(name):new URL(name,root);
    const content=fs.readFileSync(file,'utf8');
    inputs.set(name,content);
    return content;
  };
  const sources=Object.fromEntries(files.map(name=>[name,{content:load(name)}]));
  const input={language:'Solidity',sources,settings:{...compilerSettings,
    outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object','evm.deployedBytecode.immutableReferences']}}}};
  const compiled=JSON.parse(solc.compile(JSON.stringify(input),{import:name=>{
    try{return {contents:load(name)};}
    catch{return {error:'Unknown Solidity import '+name};}
  }}));
  for(const e of compiled.errors??[])if(e.severity==='error')throw Error(e.formattedMessage);
  return {contracts:compiled.contracts,inputs,compiler:solc.version()};
}

export const compileRelease=()=>compileSources(releaseEntries.map(name=>name+'.sol'));

// The historical programs and old fixtures still exercise their original ABIs.
export function compile(){
  const files=fs.readdirSync(root).filter(name=>name.endsWith('.sol'));
  return Object.assign({},...Object.values(compileSources(files).contracts));
}
