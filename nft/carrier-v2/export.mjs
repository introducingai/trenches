import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {carrierFor} from './carrier.mjs';
import {metadata} from '../carrier-v1/carrier.mjs';
const [input,output,origin]=process.argv.slice(2);
if(!input||!output||!origin)throw Error('Usage: node export.mjs PAIR_BINDINGS.json NEW_DIRECTORY HTTPS_FIELD_ORIGIN');
const base=new URL(origin);if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||base.pathname!=='/')throw Error('Expected HTTPS Field origin');
const pairs=JSON.parse(await readFile(input,'utf8'));
const bindings=Array.isArray(pairs[0])?pairs:[pairs];
if(!bindings.length||bindings.length>4000)throw Error('Expected 1–4000 pairs');
const all=[],keys=new Set();
for(const pair of bindings){
 if(!Array.isArray(pair)||pair.length!==2)throw Error('Expected pair');
 const [a,b]=pair;
 if(a.kind!=='trench'||b.kind!=='resident'||a.chainId!==b.chainId||a.catalogueRevision!==b.catalogueRevision||a.pairedCollection!==b.collection||a.pairedTokenId!==b.tokenId||a.pairedDesignId!==b.designId||b.pairedCollection!==a.collection||b.pairedTokenId!==a.tokenId||b.pairedDesignId!==a.designId)throw Error('Non-reciprocal pair');
 for(const id of pair){const k=[id.chainId,id.collection,id.tokenId,id.state].join(':');if(keys.has(k))throw Error('Duplicate identity');keys.add(k);all.push(id);}
}
// Validate identity and pinned catalogue before output; generate sequentially to bound memory.
const {identity}=await import('../carrier-v1/carrier.mjs');
const {CATALOGUE_REVISION}=await import('../carrier-v1/catalogue.mjs');
for(const id of all){identity(id);if(id.state!=='0'||id.catalogueRevision!==CATALOGUE_REVISION||id.artworkVersion!==(id.kind==='trench'?'trench-3':'gen0-v2'))throw Error('Unsupported binding');}
const dir=resolve(output);await mkdir(dir,{recursive:false});const entries=[];
for(const id of all){
 const c=carrierFor(id);entries.push(c.manifest);
 await writeFile(join(dir,c.manifest.transport.sha256+'.wav.gz'),c.compressed,{flag:'wx'});
 const url=new URL('/api/ecosystem/carrier',base);url.search=new URLSearchParams({chainId:id.chainId,collection:id.collection,tokenId:id.tokenId,state:id.state,format:'wav',sha256:c.manifest.wavSha256});
 const record=metadata(c.record,c.manifest,url.href);
 await writeFile(join(dir,c.manifest.wavSha256+'.metadata.json'),JSON.stringify(record)+'\n',{flag:'wx'});
}
// Written last: incomplete exports never have a discoverable registry.
await writeFile(join(dir,'index.json'),JSON.stringify({schema:'strata/carrier-registry/1',entries},null,2)+'\n',{flag:'wx'});
console.log('Exported',entries.length,'carriers and mint metadata; configure STRATA_CARRIER_DIRECTORY only after reviewing identities.');
