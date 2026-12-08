import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {carrierFor} from './catalogue.mjs';
import {metadata} from './carrier.mjs';
const [input,output,base]=process.argv.slice(2);
if(!input||!output||!base)throw Error('Usage: node export.mjs PAIR_BINDINGS.json NEW_OUTPUT_DIRECTORY HTTPS_BASE_URL');
const uri=new URL(base);if(uri.protocol!=='https:'||uri.search||uri.hash||uri.username||uri.password)throw Error('Use an HTTPS directory URL');
if(!uri.pathname.endsWith('/'))uri.pathname+='/';
const bindings=JSON.parse(await readFile(input,'utf8'));
if(!Array.isArray(bindings)||bindings.length!==2)throw Error('Expected one trench/resident pair');
const [a,b]=bindings;
if(a.kind!=='trench'||b.kind!=='resident'||a.chainId!==b.chainId||a.catalogueRevision!==b.catalogueRevision||a.pairedCollection!==b.collection||a.pairedTokenId!==b.tokenId||a.pairedDesignId!==b.designId||b.pairedCollection!==a.collection||b.pairedTokenId!==a.tokenId||b.pairedDesignId!==a.designId)throw Error('Pair is not reciprocal');
// Validate both sides before creating output. Never overwrite an existing export.
const carriers=bindings.map(carrierFor);const dir=resolve(output);await mkdir(dir,{recursive:false});
for(let i=0;i<2;i++){
 const c=carriers[i],stem=bindings[i].kind+'-'+bindings[i].tokenId;
 await writeFile(join(dir,stem+'.wav'),c.wav,{flag:'wx'});
 await writeFile(join(dir,stem+'.svg'),Buffer.from(c.record.image.split(',')[1],'base64'),{flag:'wx'});
 await writeFile(join(dir,stem+'.manifest.json'),JSON.stringify(c.manifest,null,2)+'\n',{flag:'wx'});
 await writeFile(join(dir,stem+'.metadata.json'),JSON.stringify(metadata(c.record,c.manifest,new URL(stem+'.wav',uri).href),null,2)+'\n',{flag:'wx'});
}
console.log('Exported both carrier files, exact artworks, bindings and metadata. Hosting and onchain registration are separate steps.');
