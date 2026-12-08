import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {CATALOGUE_REVISION} from './catalogue.mjs';
import {decode} from './carrier.mjs';
test('export validates the pair and keeps both sides reconstructible',()=>{
 const root=mkdtempSync(join(tmpdir(),'strata-carrier-'));
 try{
 const common={chainId:'31337',tokenId:'81',pairedTokenId:'81',catalogueRevision:CATALOGUE_REVISION,state:'0'};
 const pair=[{...common,kind:'trench',designId:3,pairedDesignId:3003,collection:'0x'+'1'.repeat(40),pairedCollection:'0x'+'2'.repeat(40),artworkVersion:'trench-3'}, {...common,kind:'resident',designId:3003,pairedDesignId:3,collection:'0x'+'2'.repeat(40),pairedCollection:'0x'+'1'.repeat(40),artworkVersion:'gen0-v2'}];
 const file=join(root,'bindings.json');writeFileSync(file,JSON.stringify(pair));
 const run=dir=>spawnSync(process.execPath,[fileURLToPath(new URL('export.mjs',import.meta.url)),file,dir,'https://example.invalid/carriers/'],{encoding:'utf8'});
 const dir=join(root,'output');const result=run(dir);assert.equal(result.status,0,result.stderr);
 for(const kind of ['trench','resident']){
  const stem=join(dir,kind+'-81');const manifest=JSON.parse(readFileSync(stem+'.manifest.json'));
  assert.equal(decode(readFileSync(stem+'.wav'),manifest).svg,readFileSync(stem+'.svg','utf8'));
  assert.equal(JSON.parse(readFileSync(stem+'.metadata.json')).animation_url,'https://example.invalid/carriers/'+kind+'-81.wav');
 }
 assert.notEqual(run(dir).status,0,'must not overwrite an existing export');
 pair[1].pairedDesignId=4;writeFileSync(file,JSON.stringify(pair));
 const bad=join(root,'invalid');assert.notEqual(run(bad).status,0);assert.equal(existsSync(bad),false);
 }finally{rmSync(root,{recursive:true,force:true});}
});
