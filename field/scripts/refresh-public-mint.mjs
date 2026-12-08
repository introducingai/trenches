import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {mintId,validateMintProfile} from '../server/public-mint-profile.mjs';

const manifest=JSON.parse(await readFile(new URL('../../storefront/public/trenches-public-mint.json',import.meta.url)));
if(manifest===null){console.log('Public mint deployment has not been registered.');process.exit(0);}
const profile=validateMintProfile(manifest);
const base='https://the-trenches-field-rehearsal.z3c4.chatgpt.site/api/ecosystem/ownership';
async function json(url,options={}) {
  const response=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(65000)});
  assert(response.ok,'RPC reader or authorization unavailable: HTTP '+response.status);
  return response.json();
}
for(let batch=0;batch<10;batch++){
  const health=await json(base+'/health');
  const collection=health.collections.find(c=>c.id===mintId);
  assert(collection?.chainId===profile.chainId&&collection.contract?.toLowerCase()===profile.address.toLowerCase(),'Field and release registration differ');
  if(collection.state==='projected'&&collection.lag!==null&&BigInt(collection.lag)<=12n)break;
  const body=JSON.stringify({id:mintId,contract:profile.address,deploymentTx:profile.deploymentTx,checkpoint:collection.block});
  const tokenUrl=new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
  tokenUrl.searchParams.set('audience','trenches-field-public-mint-index:'+createHash('sha256').update(body).digest('hex'));
  const {value}=await json(tokenUrl,{headers:{Authorization:'Bearer '+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}});
  const result=await json(base+'/refresh?collection='+mintId,{method:'POST',headers:{'content-type':'application/json','x-strata-identity':'Bearer '+value},body});
  console.log(result.state,result.block);
  if(result.state==='unchanged')break;
}
