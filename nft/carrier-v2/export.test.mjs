import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {carrierService} from '../../field/server/carrier-http.mjs';
import {decode} from './carrier.mjs';
test('paired export feeds mint metadata and the Field audio endpoint end-to-end',async()=>{
 const root=await mkdtemp(join(tmpdir(),'carrier-export-')),dir=join(root,'published');
 try{
  execFileSync(process.execPath,[fileURLToPath(new URL('export.mjs',import.meta.url)),fileURLToPath(new URL('../carrier-v1/example-pair.json',import.meta.url)),dir,'https://field.example']);
  const index=JSON.parse(await readFile(join(dir,'index.json'),'utf8'));assert.equal(index.entries.length,2);
  const serve=carrierService(dir);
  for(const m of index.entries){const metadata=JSON.parse(await readFile(join(dir,m.wavSha256+'.metadata.json'),'utf8'));
   const response=await serve(new Request(metadata.animation_url));assert.equal(response.status,200);
   const result=decode(Buffer.from(await response.arrayBuffer()),m);
   assert.equal(result.svg,Buffer.from(metadata.image.split(',')[1],'base64').toString());
   assert.deepEqual(metadata.properties.strata0xCarrier,m);
  }
 }finally{await rm(root,{recursive:true,force:true});}
});
