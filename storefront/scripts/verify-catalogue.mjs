import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=new URL('../public/',import.meta.url);
const upstreamPath=process.argv[2] || fileURLToPath(new URL('../../field/web/',import.meta.url));
const {archive,canaries,getEdition,getEditions,catalogueSize,featuredEditions,groundImage}=await import(new URL('market-data.mjs',root));
const upstream=await import(pathToFileURL(resolve(upstreamPath,'edition.mjs')));
const hash=(bytes)=>createHash('sha256').update(bytes).digest('hex');
for(const file of ['edition','edition-pigments','kenan-study','source']){
  assert.deepEqual(readFileSync(new URL('field-catalogue/'+file+'.mjs',root)),readFileSync(resolve(upstreamPath,file+'.mjs')));
}
const index=getEditions();const groups=new Map();
assert.equal(index.length,catalogueSize);
for(let n=1;n<=4000;n++){
 const expected=upstream.edition(n), item=getEdition(n), row=index[n-1];
 assert.deepEqual([item.id,row.family,item.family,item.site,item.stone,item.resident,item.fitting],[n,expected.form,expected.form,expected.evidence.site,expected.stone,expected.resident.name,expected.module]);
 assert.deepEqual(item.pigment,expected.pigment);
 assert.deepEqual(row.pigment,expected.pigment);
 for(const channel of ['surface','edge','floor','ink']) assert.ok(item.reliefSvg.includes(expected.pigment[channel]));
 assert.equal(item.planSvg,upstream.planSvg(expected));assert.ok(item.reliefSvg.includes('Axonometric plate of trench '+n+'"'));
 assert.equal(new URL(row.fieldUrl).hash,'#edition-'+n);
 groups.set(item.family,1+(groups.get(item.family)||0));
}
for(const n of featuredEditions){
 const image=readFileSync(new URL(groundImage(getEdition(n)),root));
 assert.equal(image.toString('ascii',8,12),'WEBP');
}
assert.equal(getEdition(3).reliefSvg,readFileSync(new URL('assets/featured-0003.svg',root),'utf8').trim());
assert.equal(groups.size,4);
assert.deepEqual([...groups.values()],[1000,1000,1000,1000]);
assert.deepEqual(canaries.map(c=>c.transferable),[true,false]);
for(const c of canaries){
 assert.equal(new URL(c.openseaUrl).pathname,'/item/robinhood/'+c.address+'/1');
 assert.equal(c.imageSha256,hash(readFileSync(new URL(c.imageUrl,root))));
}
const proof=JSON.parse(readFileSync(new URL(archive.receiptUrl,root)));
assert.equal(+proof.domain.chainId,31337);
assert.equal(+proof.message.result.originEdition,archive.originEdition);
assert.equal(+proof.message.result.hostEdition,archive.hostEdition);
assert.equal(proof.layer.sectionSha256,'0x'+hash(readFileSync(new URL(archive.imageUrl,root))));
assert.equal(proof.layer.sectionSha256,'0x'+archive.sectionSha256);
assert.equal(proof.councilSnapshot.threshold,2);
for(const i of [-1,0,4001,'abc',null,[],1.5])assert.throws(()=>getEdition(i),RangeError);
console.log('4,000 production catalogue records, pigment traits and plan SVGs match. Both chain images and archived proof match their recorded SHA-256. All four families, detail links and invalid IDs passed.');
