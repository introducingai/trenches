import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {check,jpegShape} from './verify.mjs';
const e=JSON.parse(await readFile(new URL('endorsement.json',import.meta.url),'utf8'));
const pin=(await readFile(new URL('witness.sha256',import.meta.url),'utf8')).trim();
test('original JPEG file and all ordered pages are bound to NFT 3001', async()=>{
  const r=await check(e,pin);
  assert.equal(r.tokenId,'3001');
  assert.equal(r.fileBytes,739913);
  assert.equal(r.pageCount,31);
  assert.equal(r.fileSha256,'11ef7f43ce834afe72ab77048876809a02010ad15ac3a0d9b9499ed4ed573fbc');
});
test('different file, chain, token, archive, dimensions, page order or purpose cannot reuse the endorsement',async()=>{
  for(const changes of [{fileSha256:'00'.repeat(32)},{mimeType:'image/png'},{fileBytes:123},
    {collection:'0x'+'0'.repeat(40)},{chainId:'1'},{tokenId:'3002'},{width:5},{pageAddressesSha256:'ff'.repeat(32)},
    {purpose:'transfer'}]){
    const changed={...e,claim:{...e.claim,...changes}};
    await assert.rejects(()=>check(changed,pin));
  }
});
test('wrong witness, signature, claimed message or FIPS context fails',async()=>{
  const signature=Buffer.from(e.signatureBase64,'base64'); signature[455]^=32;
  await assert.rejects(()=>check({...e,signatureBase64:signature.toString('base64')},pin));
  await assert.rejects(()=>check(e,'00'.repeat(32)));
  await assert.rejects(()=>check({...e,messageSha256:'00'.repeat(32)},pin));
  await assert.rejects(()=>check({...e,context:'mint'},pin));
});
test('the JPEG dimensions are read from the file itself',async()=>{
  const image=await readFile(new URL('../brallier-formation.jpg',import.meta.url));
  assert.deepEqual(jpegShape(image),{width:1607,height:908});
  assert.throws(()=>jpegShape(image.subarray(0,-7)),/Incomplete JPEG/);
});
