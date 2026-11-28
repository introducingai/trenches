import {mkdirSync,writeFileSync} from 'node:fs';
import {buildTarget,verifyTarget} from './audit-target.mjs';

const [action,...extra]=process.argv.slice(2);
if(extra.length||![undefined,'--build','--write-manifest'].includes(action))throw Error('Use --build, --write-manifest, or no option to verify');
const {artifacts,manifest}=action==='--write-manifest'?buildTarget():verifyTarget();
if(action==='--write-manifest')writeFileSync(new URL('../audit-target.json',import.meta.url),JSON.stringify(manifest,null,2)+'\n');
if(action==='--build'){
  const dir=new URL('../build/',import.meta.url);
  mkdirSync(dir,{recursive:true});
  for(const name of manifest.deployment){
    const a=artifacts[name];
    writeFileSync(new URL(name+'.json',dir),JSON.stringify({contract:name,abi:a.abi,creationBytecode:'0x'+a.evm.bytecode.object,
      runtimeTemplate:'0x'+a.evm.deployedBytecode.object,immutableReferences:a.evm.deployedBytecode.immutableReferences},null,2)+'\n');
  }
}
console.log('Canonical Strata text target; compiler',manifest.compiler);
for(const name of manifest.deployment)console.log(name,manifest.artifacts[name].runtimeTemplateBytes,'runtime template bytes;',manifest.constructorInitBytes[name],'init bytes');
console.log(Object.keys(manifest.sourceSha256).length,'reachable Solidity sources and',Object.keys(manifest.javascriptSha256).length,'local build, field and witness modules.');
