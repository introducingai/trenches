import {generateKeyPairSync,sign} from 'node:crypto';
import {mkdtemp,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {claimFor,message,sha} from './verify.mjs';
const {privateKey,publicKey}=generateKeyPairSync('ml-dsa-65');
const der=publicKey.export({type:'spki',format:'der'});
const keyId=sha(der.subarray(22)),claim=await claimFor(keyId),data=message(claim);
const statement={algorithm:'ML-DSA-65',context:'',claim,messageSha256:data.toString('hex'),publicKeySpkiBase64:der.toString('base64'),
  signatureBase64:sign(null,data,privateKey).toString('base64')};
const dir=await mkdtemp(path.join(os.tmpdir(),'strata-archive-witness-'));
await writeFile(path.join(dir,'witness.sha256'),keyId+'\n');
await writeFile(path.join(dir,'endorsement.json'),JSON.stringify(statement,null,2)+'\n');
console.log(dir);
