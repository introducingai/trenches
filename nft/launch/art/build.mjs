// Source geometry is checked in beside the Gen-0 study. Only the final standalone PNG bytes are minted.
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {trenchPlate,residentPlate} from '../../rehearsal/catalogue/pair-profile.mjs';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const tmp=mkdtempSync(join(tmpdir(),'trenches-launch-art-'));
const samples=[];
try {
  for(const design of [2,3]) for(const kind of ['trench','resident']) {
    const plate=kind==='trench'?trenchPlate(design,3):residentPlate(design);
    const source=join(tmp,'input.svg'), render=join(tmp,'output.png');
    writeFileSync(source,plate.svg);
    const result=spawnSync('inkscape',[source,'--export-width=192','--export-filename='+render],{encoding:'utf8'});
    if(result.status!==0)throw Error(result.error?.message??result.stderr);
    const normalized=spawnSync('magick',[render,'-strip','-define','png:exclude-chunks=date,time','PNG32:-'],{maxBuffer:2**20});
    if(normalized.status!==0)throw Error(normalized.error?.message??normalized.stderr.toString());
    const name=kind+'-'+design+'.png', bytes=normalized.stdout;
    writeFileSync(new URL(name,import.meta.url),bytes);
    samples.push({kind,design,file:name,fieldSvgSha256:sha(readFileSync(source)),pngSha256:sha(bytes),bytes:bytes.length});
  }
  writeFileSync(new URL('manifest.json',import.meta.url),JSON.stringify({source:'nft/rehearsal/catalogue/pair-profile.mjs',trenchCatalogueVersion:3,samples},null,2)+'\n');
} finally {rmSync(tmp,{recursive:true,force:true});}
