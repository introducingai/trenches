// Rasterize the candidate PNG profile using the exact checked-in study generator.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {anatomyPlate} from '../../rehearsal/catalogue/resident-anatomy.mjs';
import {trenchPlate,residentPlate,supply} from '../../rehearsal/catalogue/pair-profile.mjs';
const run=promisify(execFile);
const root=resolve(process.argv[2]??'');
assert(process.argv[2],'Usage: node render-catalogue.mjs OUTPUT_DIRECTORY [WORKERS]');
const workers=Number(process.argv[3]??4);
const mode=process.argv[4]??'engineering';
assert(['engineering','anatomy'].includes(mode));
assert(Number.isInteger(workers)&&workers>=1&&workers<=16);
const svgDir=join(root,'svg'),pngDir=join(root,'normalized');
await Promise.all([mkdir(svgDir,{recursive:true}),mkdir(pngDir,{recursive:true})]);
const records=[];
const groups=[];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
for(let first=1;first<=supply;first+=20){
  const files=[];
  for(let design=first;design<Math.min(first+20,supply+1);design++){
    for(const kind of mode==='anatomy'?['anatomy']:['trench','resident']){
      const svg=kind==='trench'?trenchPlate(design,3).svg:kind==='anatomy'?anatomyPlate(design,'gen0-v2').svg:residentPlate(design).svg;
      const stem=kind+'-'+design;
      const path=join(svgDir,stem+'.svg');
      files.push(path);
      records.push({kind,design,file:stem+'.png',svgSha256:sha(svg)});
      await writeFile(path,svg);
    }
  }
  groups.push(files);
}
const fixtures=JSON.parse(await readFile(new URL('../art/manifest.json',import.meta.url),'utf8'));
const renderOptions={maxBuffer:16*1024*1024,env:{...process.env,OMP_NUM_THREADS:'1',MAGICK_THREAD_LIMIT:'1'}};
let completed=0;
if(mode==='anatomy'){
  await run('python3',[fileURLToPath(new URL('./render-anatomy.py',import.meta.url)),root,String(workers)],renderOptions);
}else await Promise.all(Array.from({length:workers},async()=>{
  for(let files; (files=groups.shift()); ){
    await run('inkscape',['--export-width=192','--export-type=png',...files],renderOptions);
    await run('magick',['mogrify','-path',pngDir,'-strip','-define','png:exclude-chunks=date,time','-define','png:color-type=6','-format','png',...files.map(path=>path.slice(0,-4)+'.png')],renderOptions);
    completed+=files.length;
    if(completed%800===0)console.log('Rendered',completed,'of',records.length);
  }
}));
for(const record of records){
  const bytes=await readFile(join(pngDir,record.file));
  Object.assign(record,{pngSha256:sha(bytes),bytes:bytes.length,width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)});
}
for(const f of mode==='engineering'?fixtures.samples:[]){
  const match=records.find(r=>r.kind===f.kind&&r.design===f.design);
  assert.equal(match.svgSha256,f.fieldSvgSha256);
  assert.equal(match.pngSha256,f.pngSha256);
}
const versions=await Promise.all([run('inkscape',['--version']),run('magick',['--version'])]);
await writeFile(join(root,mode==='engineering'?'inventory.json':'inventory-anatomy.json'),JSON.stringify({
  supplyPerKind:supply,anatomyDecoder:mode==='anatomy'?JSON.parse(await readFile(join(root,'anatomy-decoder.json'),'utf8')):undefined,inkscape:versions[0].stdout.trim(),imageMagick:versions[1].stdout.split('\n')[0],records
})+'\n');
if(mode==='engineering')console.log('Verified all four pinned fixture SVG and PNG digests.');
