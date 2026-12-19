import {generateKeyPairSync, sign} from 'node:crypto';
import {mkdtemp, readFile, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {profile, role, messageOf, sha, signatureContext} from './standard.mjs';
import {loadInputs, measurePacket, nextClaim} from './verify.mjs';

const round = new URL('../',import.meta.url);
const inputs = await loadInputs(round);
const report = JSON.parse(await readFile(new URL('codec/results.json',round),'utf8'));
const {privateKey,publicKey} = generateKeyPairSync('ml-dsa-65');
const der = publicKey.export({type:'spki',format:'der'});
const authority = {algorithm:'ML-DSA-65',keyId:sha(der.subarray(22)),spkiSha256:sha(der),publicKeySpkiBase64:der.toString('base64')};
const domain = {chainId:'31337',collection:'0xe7f1725e7734ce288f8367e1bb143e90bb3f0512'};
const policy = {schema:profile,...domain,keyId:authority.keyId};
const book = {schema:profile,role,domain,authority,assets:[]};
for (const identity of inputs.identities) {
  const clip=report.clips.find(item => item.id===identity.id);
  const asset={id:identity.id, tokenId:identity.tokenId, width:identity.width,height:identity.height,pixelSha256:identity.pixelSha256,revisions:[]};
  let prior=null;
  for (const packetPath of [clip.baselinePacket,clip.bestPacket]) {
    const packet=await readFile(new URL(packetPath,inputs.codec));
    const measured=await measurePacket(packet,identity,inputs);
    const claim=nextClaim(identity,prior,measured,policy);
    if (prior && measured.packetBytes>=prior.packetBytes) throw Error('No measured improvement');
    const data=messageOf(claim);
    const signature=sign(null,data,{key:privateKey,context:signatureContext});
    asset.revisions.push({claim,claimSha256:data.toString('hex'),signatureBase64:signature.toString('base64'),packetPath});
    prior=claim;
  }
  book.assets.push(asset);
}
const output=await mkdtemp(path.join(os.tmpdir(),'strata-still-public-'));
for(const [name,value] of [['policy.json',policy],['revisions.json',book]]) {
  await writeFile(path.join(output,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
}
console.log(output);
