import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
if(!process.argv[2])throw Error('Usage: node carrier-coverage.mjs CATALOGUE_REPOSITORY');
const root=resolve(process.argv[2]);
const {trenchPlate,record,supply}=await import(pathToFileURL(resolve(root,'nft/rehearsal/catalogue/pair-profile.mjs')));
const {anatomyPlate}=await import(pathToFileURL(resolve(root,'nft/rehearsal/catalogue/resident-anatomy.mjs')));
import {createHash} from 'node:crypto';
const result={revision:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),designsPerKind:supply,kinds:{}};
for(const kind of ['trench','resident']){
 const hashes=new Set();let audioFields=0,failures=[];
 for(let id=1;id<=supply;id++){
  try{
   const p=kind==='trench'?trenchPlate(id,3):anatomyPlate(id,'gen0-v2');
   const r=record(p); hashes.add(createHash('sha256').update(p.svg).digest('hex'));
   if(/"(?:audio|audio_url|animation_url|carrier|carrierHash|carrier_hash)"\s*:/.test(JSON.stringify(r)))audioFields++;
  }catch(e){failures.push({id,error:e.message});}
 }
 result.kinds[kind]={recordsGenerated:supply-failures.length,uniqueSVGs:hashes.size,recordsWithAudioFields:audioFields,failures};
}
console.log(JSON.stringify(result,null,2));
