import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evidenceDigest,claimDigest,profile,suite,sha384,spkiPrefix,zero,verifyBook } from './protocol.mjs';
import { referenceFiles } from './verify.mjs';

export function issueKey() {
  const {publicKey,privateKey} = generateKeyPairSync('ml-dsa-65');
  const der = publicKey.export({format:'der',type:'spki'});
  if (der.length !== 1974 || !der.subarray(0,22).equals(spkiPrefix)) throw Error('Unexpected ML-DSA-65 key encoding');
  const raw = der.subarray(22);
  return {privateKey,public:{id:sha384(raw),rawBase64:raw.toString('base64')}};
}
export function signRecord(claim,keys) {
  const data = claimDigest(claim);
  return {claim,signatures:keys.map(key => sign(null,data,{key:key.privateKey,context:Buffer.alloc(0)}).toString('base64'))};
}
export function issueFixture(reference,first,second) {
  const root = first.public.id;
  const open = signRecord({profile,action:'open',suite,...reference.scope,seq:0,epoch:0,parent:zero,signer:root,successor:'',rgbSha384:'',jpegSha384:'',evidenceSha384:''},[first]);
  const rotate = signRecord({...open.claim,action:'rotate',seq:1,epoch:1,parent:claimDigest(open.claim).toString('hex'),successor:second.public.id},[first,second]);
  const renew = signRecord({...open.claim,action:'renew',seq:2,epoch:1,parent:claimDigest(rotate.claim).toString('hex'),signer:second.public.id,rgbSha384:sha384(reference.rgb),jpegSha384:sha384(reference.jpeg),evidenceSha384:evidenceDigest(reference.legacyRecords,[open,rotate],[first.public,second.public])},[second]);
  const fixture = {profile,keys:[first.public,second.public],records:[open,rotate,renew]};
  const checkpoint = {root,head:claimDigest(renew.claim).toString('hex')};
  verifyBook(fixture,checkpoint,reference);
  return {fixture,checkpoint};
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  if (process.argv.length !== 3) throw Error('Use generate.mjs NEW_OUTPUT_DIRECTORY');
  const samples = issueFixture(await referenceFiles(),issueKey(),issueKey());
  const out = resolve(process.argv[2]);
  // A new fixture starts an independent trust domain. Preserve published anchors.
  await mkdir(out);
  for (const [name,value] of Object.entries(samples)) await writeFile(join(out,name+'.json'),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
}
