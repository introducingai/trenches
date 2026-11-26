import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {tokenRecord,composePlate,editions} from '../field/web/resident-plates.mjs';

for(const [family,birth] of Object.entries(editions)){
  test(family+' metadata embeds its reproducible plate',async()=>{
    const record=await tokenRecord(family,birth.seed);
    const svg=Buffer.from(record.image.split(',')[1],'base64');
    assert.equal(createHash('sha256').update(svg).digest('hex'),record.properties.sha256);
    assert.equal(svg.toString(),composePlate(family,birth.seed).svg);
    assert.deepEqual(svg,readFileSync(new URL('../cut-room/public/residents/'+family+'.svg',import.meta.url)));
    const impression={wallId:1,commitment:'1'.repeat(64),imageSha256:'a'.repeat(64)};
    const changed=await tokenRecord(family,birth.seed,impression);
    assert.notEqual(record.properties.sha256,changed.properties.sha256);
    assert.deepEqual(changed,await tokenRecord(family,birth.seed,impression));
    assert.doesNotMatch(svg.toString(),/href=|<image|<script|ipfs:/);
  });
}
