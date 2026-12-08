import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {carrierService,carrierPath} from './carrier-http.mjs';
import {carrierFor} from '../../nft/carrier-v2/carrier.mjs';
const pair=JSON.parse(await readFile(new URL('../../nft/carrier-v1/example-pair.json',import.meta.url)));
const request=(id,extra={},method='GET')=>new Request('https://field.example'+carrierPath+'?'+new URLSearchParams({chainId:id.chainId,collection:id.collection,tokenId:id.tokenId,...extra}),{method});
test('registry serves exact bounded audio with explicit operator trust; never invents holdings',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'carrier-http-'));
 try{
  const c=carrierFor(pair[0]);await writeFile(join(directory,'index.json'),JSON.stringify({schema:'strata/carrier-registry/1',entries:[c.manifest]}));
  await writeFile(join(directory,c.manifest.transport.sha256+'.wav.gz'),c.compressed);
  const service=carrierService(directory);let r=await service(request(pair[0]));assert.equal(r.status,200);const d=await r.json();assert.equal(d.trust,'operator-registered');assert.equal(d.onchainBindingVerified,false);
  r=await service(new Request(d.audioURL));assert.equal(r.status,200);assert.deepEqual(Buffer.from(await r.arrayBuffer()),c.wav);
  r=await service(request(pair[0],{format:'wav',sha256:'0'.repeat(64)}));assert.equal(r.status,409);
  r=await service(request({...pair[0],tokenId:'2'}));assert.equal(r.status,404);
  r=await service(request({...pair[0],chainId:'1'}));assert.equal(r.status,404);
  r=await service(request({...pair[0],tokenId:'../index.json'}));assert.equal(r.status,400);
  r=await service(request(pair[0],{},'POST'));assert.equal(r.status,405);
  r=await carrierService(undefined)(request(pair[0]));assert.equal(r.status,503);assert.equal((await r.json()).state,'not-configured');
  const corrupt=Buffer.from(c.compressed);corrupt[corrupt.length-1]^=1;await writeFile(join(directory,c.manifest.transport.sha256+'.wav.gz'),corrupt);
  r=await service(new Request(d.audioURL));assert.equal(r.status,503);
  await writeFile(join(directory,'index.json'),JSON.stringify({schema:'strata/carrier-registry/1',entries:[c.manifest,c.manifest]}));
  r=await carrierService(directory)(request(pair[0]));assert.equal(r.status,503);
 }finally{await rm(directory,{recursive:true,force:true});}
});
