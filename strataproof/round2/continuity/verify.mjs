import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { claimBytes, checkSignature, checkNext, messageOf, authorityOf } from '../profile/standard.mjs';
import { replay } from '../profile/verify.mjs';
import { verifyBook } from './protocol.mjs';

// An independently known anchor of the historical Round 2 research collection.
const historical = {
  chainId:'31337', collection:'0xe7f1725e7734ce288f8367e1bb143e90bb3f0512', tokenId:'2001',
  head:'abb140c65ef7958ffda28e9c561ca8d7b483836307d3d2cfacdcabd9277eff04',
  keyId:'e3d4359a83140a785e6d9d1a8bc1597e726d11b88d08c7a55550009d139c0a9c',
};

export async function referenceFiles(round = new URL('../',import.meta.url)) {
  const [legacy,rgb,jpeg,book] = await Promise.all([
    replay(round), readFile(new URL('photos/channel-islands.rgb',round)), readFile(new URL('photos/channel-islands-reference.jpg',round)),
    readFile(new URL('profile/revisions.json',round),'utf8').then(JSON.parse),
  ]);
  const asset = legacy.assets.find(record => record.tokenId === historical.tokenId);
  if (!asset || asset.head !== historical.head || legacy.keyId !== historical.keyId ||
      legacy.domain.chainId !== historical.chainId || legacy.domain.collection !== historical.collection) throw Error('Legacy checkpoint mismatch');
  const signer = authorityOf(book.authority,historical);
  const storedAsset = book.assets.find(item => item.tokenId === historical.tokenId);
  let prior = null;
  const legacyRecords = storedAsset.revisions.map(entry => {
    checkNext(entry.claim,prior,storedAsset,historical);
    checkSignature(entry,signer);
    prior = entry.claim;
    return {publicKey:Buffer.from(book.authority.publicKeySpkiBase64,'base64').subarray(22),
      claimBytes:claimBytes(entry.claim),signature:Buffer.from(entry.signatureBase64,'base64')};
  });
  if (messageOf(prior).toString('hex') !== asset.head) throw Error('Unexpected legacy evidence head');
  const scope = {...legacy.domain,tokenId:asset.tokenId,legacyHead:asset.head,pixelSha256:asset.pixelSha256,width:prior.width,height:prior.height};
  return {scope,rgb,jpeg,legacyRecords};
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    const args = process.argv.slice(2);
    if (args.length !== 4 || args[0] !== '--root' || args[2] !== '--head') throw Error('Use verify.mjs --root ROOT_SHA384 --head HEAD_SHA384');
    const fixture = JSON.parse(await readFile(new URL('fixture.json',import.meta.url),'utf8'));
    const result = verifyBook(fixture,{root:args[1],head:args[3]},await referenceFiles());
    console.log(JSON.stringify(result,null,2));
  } catch (error) {
    console.error('Continuity verification failed:',error.message);
    process.exitCode = 1;
  }
}
