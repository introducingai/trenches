import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,join,posix} from 'node:path';
import {AbiCoder,keccak256} from 'ethers';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
import {compilerSettings,compileRelease,releaseEntries} from './compile.mjs';
import {deployArguments} from './specimen.mjs';
import {registry,registryCode} from './registry.mjs';

const require=createRequire(import.meta.url);
const root=new URL('../../',import.meta.url);
const manifestFile=new URL('../audit-target.json',import.meta.url);
const components={
  FieldWitnesses:'FieldWitnesses.sol',RecipePressV2:'RecipePressV2.sol',StrataTextPair:'StrataTextPair.sol',
  BoundResident:'TrenchPair.sol',CutAccount:'CutAccount.sol',PrintRenderer:'PrintRenderer.sol',
  ArtworkBytes:'PrintRenderer.sol',CutPageV2:'RecipePressV2.sol'
};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const ordered=entries=>Object.fromEntries([...entries].sort(([a],[b])=>a<b?-1:a>b?1:0));
const raw=hex=>Buffer.from(hex.replace(/^0x/,''),'hex');
const sources=[
  'nft/scripts/audit-target.mjs','nft/scripts/check.mjs','nft/scripts/compile.mjs','nft/scripts/deploy-strata.mjs',
  'nft/scripts/strata-relay.mjs','field/server/press.mjs','field/server/sponsor.mjs','field/evm/sponsored-result.mjs'
];

function javascriptInputs(){
  const pending=[...sources],seen=new Map();
  while(pending.length){
    const name=pending.pop();
    if(seen.has(name))continue;
    const text=readFileSync(new URL(name,root),'utf8');
    seen.set(name,hash(text));
    const ast=acorn.parse(text,{ecmaVersion:'latest',sourceType:'module',allowHashBang:true});
    function follow(node){
      if(!node.source)return;
      const specifier=node.source.value;
      if(typeof specifier!=='string')throw Error('Computed module input in '+name);
      if(!specifier.startsWith('.'))return;
      const file=posix.normalize(posix.join(posix.dirname(name),specifier));
      if(!file.startsWith('nft/')&&!file.startsWith('field/'))throw Error('Unexpected module '+file);
      pending.push(file);
    }
    walk.simple(ast,{ImportDeclaration:follow,ExportNamedDeclaration:follow,ExportAllDeclaration:follow,ImportExpression:follow});
  }
  return ordered(seen);
}

export function buildTarget(){
  const {contracts,inputs,compiler}=compileRelease();
  const artifacts=Object.fromEntries(Object.entries(components).map(([name,file])=>[name,contracts[file][name]]));
  const code={};
  // All source-level deployables instantiated by this line, directly or internally.
  // The registry's ERC-6551 account proxy is emitted by external registry bytecode.
  for(const [name,source] of Object.entries(components)){
    const a=artifacts[name],creation=raw(a.evm.bytecode.object),runtime=raw(a.evm.deployedBytecode.object);
    if(runtime.length>24576)throw Error('Runtime limit exceeded by '+name);
    code[name]={source,creationBytes:creation.length,creationSha256:hash(creation),runtimeTemplateBytes:runtime.length,
      runtimeTemplateSha256:hash(runtime),abiSha256:hash(JSON.stringify(a.abi))};
  }
  const ctor=deployArguments(),coder=AbiCoder.defaultAbiCoder();
  const address=i=>'0x'+i.toString(16).padStart(40,'0');
  const init={
    FieldWitnesses:code.FieldWitnesses.creationBytes+raw(coder.encode(['address[]','uint8'],[Array.from({length:8},(_,i)=>address(i+1)),2])).length,
    RecipePressV2:code.RecipePressV2.creationBytes,
    StrataTextPair:code.StrataTextPair.creationBytes+raw(coder.encode(['bytes','bytes','bytes','bytes','address','address'],[...ctor,address(1),address(2)])).length
  };
  for(const [name,bytes] of Object.entries(init))if(bytes>49152)throw Error(name+' init exceeds Shanghai limit');
  const pkg=JSON.parse(readFileSync(new URL('nft/package.json',root)));
  const pins={...pkg.dependencies,...pkg.devDependencies};
  for(const [name,version] of Object.entries(pins)){
    const entry=require.resolve(name==='@openzeppelin/contracts'?name+'/package.json':name);
    let dir=dirname(entry);
    for(;;){
      const file=join(dir,'package.json');
      const pkg=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{};
      if(pkg.name===name){
        if(pkg.version!==version)throw Error('Installed '+name+' '+pkg.version+' differs from pinned '+version);
        break;
      }
      const parent=dirname(dir);
      if(parent===dir)throw Error('Cannot identify installed '+name);
      dir=parent;
    }
  }
  const lockFiles=['nft/package-lock.json','field/evm/package-lock.json'];
  const manifest={
    schema:'trenches/nft-audit-target/1',contractProfile:3,compactRecipeVersion:2,textReceiptVersions:[3,4],
    deployment:releaseEntries,
    inheritedPairSources:['StrataPair.sol','TrenchPair.sol'],
    internallyCreated:['BoundResident','CutAccount','PrintRenderer','ArtworkBytes','CutPageV2'],
    inlinedArtLibraries:['OriginalCuts','MarketPageV2'],
    historicalStandalone:['TrenchPair','PressPair','RecipePress','StrataPair'],
    constructorInitBytes:init,compiler,settings:compilerSettings,packages:pins,
    lockfileSha256:ordered(lockFiles.map(name=>[name,hash(readFileSync(new URL(name,root)))])),
    externalRegistry:{address:registry,runtimeBytes:raw(registryCode).length,runtimeKeccak256:keccak256(registryCode)},
    fixedBirth:[...ctor].map((input,i)=>({field:['plan','portrait','trenchAttributes','residentAttributes'][i],bytes:input.length,sha256:hash(input)})),
    sourceSha256:ordered([...inputs].map(([name,source])=>[name.startsWith('@')?name:'nft/contracts/'+name,hash(source)])),
    javascriptSha256:javascriptInputs(),artifacts:code
  };
  return {artifacts,manifest};
}

export function verifyTarget(){
  const build=buildTarget();
  const expected=JSON.parse(readFileSync(manifestFile,'utf8'));
  if(JSON.stringify(expected)!==JSON.stringify(build.manifest))throw Error('Audit target differs. Review source, compiler, dependency and fixture changes before regenerating audit-target.json.');
  return build;
}
