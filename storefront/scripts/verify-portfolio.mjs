import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateHolding,verifyCanaryImage} from '../public/portfolio-policy.mjs';
import {canaries} from '../public/market-data.mjs';
const holder='0x'+'1'.repeat(40);
for(const item of canaries){
 const bytes=await readFile(new URL('../public/'+item.imageUrl,import.meta.url));
 const record={chainId:item.chainId,contract:item.address,tokenId:'1',owner:holder,block:'123',locked:!item.transferable,image:'data:image/svg+xml;base64,'+bytes.toString('base64')};
 assert.equal(validateHolding(record,item,holder),true);
 assert.equal(validateHolding(record,item,'0x'+'2'.repeat(40)),false);
 for(const bad of [{chainId:1},{contract:holder},{tokenId:'2'},{owner:'bad'},{block:'bad'},{locked:item.transferable}])assert.throws(()=>validateHolding({...record,...bad},item,holder));
 await verifyCanaryImage(record,item);
 await assert.rejects(()=>verifyCanaryImage({...record,image:'data:image/svg+xml;base64,'+Buffer.from('<svg/>').toString('base64')},item));
}
console.log('Portfolio identity, ownership, lock and artwork tampering checks passed.');
