import {configuredOwnership} from './ownership-http.mjs';
import {allowedIndexTrigger} from './index-trigger.mjs';
import {mintId,validateMintProfile} from './public-mint-profile.mjs';

// The caller can only ask to advance a registered cursor. The Worker reads all chain evidence itself.
export async function refreshPublicMint(request,env,store,authorize=allowedIndexTrigger,fetcher=fetch) {
  const reply=(body,status)=>Response.json(body,{status,headers:{'cache-control':'no-store'}});
  if(new URL(request.url).searchParams.get('collection')!==mintId)return reply({state:'not-configured'},404);
  if(request.method!=='POST')return reply({state:'invalid'},405);
  if(env.STRATA_PUBLIC_MINT_INDEX_ENABLED!=='true'||!env.STRATA_PUBLIC_MINT_PROFILE_JSON)return reply({state:'not-configured'},503);
  if(!request.headers.has('x-strata-identity'))return reply({state:'forbidden'},403);
  try{
    const profile=validateMintProfile(JSON.parse(env.STRATA_PUBLIC_MINT_PROFILE_JSON));
    const raw=await request.text();
    if(raw.length>512)return reply({state:'invalid'},413);
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),b=>b.toString(16).padStart(2,'0')).join('');
    if(!await authorize(request,digest,undefined,true))return reply({state:'forbidden'},403);
    const job=JSON.parse(raw);
    if(job.id!==mintId||job.contract!==profile.address||job.deploymentTx!==profile.deploymentTx)return reply({state:'registration-mismatch'},409);
    const previous=await store.load(profile.chainId,profile.address);
    if((previous?.index.block??null)!==job.checkpoint)return reply({state:'cursor-advanced'},409);
    const result=await configuredOwnership(env,store,fetcher).refresh(mintId,{chunkSize:1500,maxBlocks:3000,maxLogs:16000});
    return reply({state:result.state,block:result.index?.block??null},200);
  }catch{return reply({state:'unavailable'},503);}
}
