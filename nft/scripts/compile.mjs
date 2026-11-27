import fs from 'node:fs';
import {createRequire} from 'node:module';
import solc from 'solc';
const require=createRequire(import.meta.url);
const root=new URL('../contracts/',import.meta.url);
export function compile() {
  const sources=Object.fromEntries(fs.readdirSync(root).filter(n=>n.endsWith('.sol')).map(n=>[n,{content:fs.readFileSync(new URL(n,root),'utf8')}]));
  const input={language:'Solidity',sources,settings:{viaIR:true,optimizer:{enabled:true,runs:200},evmVersion:'shanghai',
    metadata:{bytecodeHash:'none'},outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}};
  const compiled=JSON.parse(solc.compile(JSON.stringify(input),{import:p=>{
    try{return {contents:fs.readFileSync(require.resolve(p),'utf8')};}
    catch{return {error:'Unknown Solidity import '+p};}
  }}));
  for(const e of compiled.errors??[]) if(e.severity==='error') throw Error(e.formattedMessage);
  return Object.assign({},...Object.values(compiled.contracts));
}
