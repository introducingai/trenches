import {ownershipService} from './ownership-service.mjs';
import {mintId,validateMintProfile} from './public-mint-profile.mjs';
export const ownershipPath='/api/ecosystem/ownership';
const publicMintRpc='https://rpc.testnet.chain.robinhood.com';
let minute=0,reads=0,coolingUntil=0;
export function takePublicMintRead(now=Date.now()){
 const period=Math.floor(now/60000);
 if(period!==minute){minute=period;reads=0;}
 if(now<coolingUntil||reads>=300)throw Error('Public mint RPC budget exhausted');
 reads++;
}
export function configuredOwnership(env,store,fetcher=fetch){
 const registrations=[];
 if(env.STRATA_INDEX_ENABLED==='true'&&env.STRATA_GENESIS_TRENCH&&/^0x[0-9a-f]{40}$/i.test(env.STRATA_GENESIS_TRENCH)&&/^\d+$/.test(env.STRATA_GENESIS_DEPLOYMENT_BLOCK||'')&&env.STRATA_GENESIS_RPC_URL){
  registrations.push({id:'genesis',chainId:46630,address:env.STRATA_GENESIS_TRENCH,deploymentBlock:env.STRATA_GENESIS_DEPLOYMENT_BLOCK});
 }
 if(env.STRATA_PUBLIC_MINT_INDEX_ENABLED==='true'&&env.STRATA_PUBLIC_MINT_PROFILE_JSON){
  try{
   const registration=validateMintProfile(JSON.parse(env.STRATA_PUBLIC_MINT_PROFILE_JSON));
   if(registration.address.toLowerCase()!==env.STRATA_GENESIS_TRENCH?.toLowerCase())registrations.push(registration);
  }catch{ /* Unreviewed or incomplete public registration cannot affect Genesis. */ }
 }
 return ownershipService({store,registrations,rpcFor:r=>async(method,params)=>{
  const url=new URL(r.id===mintId?publicMintRpc:env.STRATA_GENESIS_RPC_URL);if(url.protocol!=='https:')throw Error('RPC configuration');
  async function read(endpoint){
  const response=await fetcher(endpoint,{method:'POST',redirect:'error',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(10000)});
  if(r.id===mintId&&response.status===429)coolingUntil=Date.now()+60000;
  if(!response.ok)throw Error('RPC unavailable');const data=await response.json();if(data.id!==1||data.error||data.result==null)throw Error('RPC response');return data.result;
  }
  if(r.id===mintId){takePublicMintRead();return read(url.href);}
  try{return await read(url.href);}catch(error){if(fetcher!==fetch)throw error;return read('https://rpc.testnet.chain.robinhood.com');}
 }});
}
export async function ownershipHttp(request,service){
 const headers={'access-control-allow-origin':'*','cache-control':'no-store'};
 const reply=(body,status=200)=>Response.json(body,{status,headers});
 if(request.method!=='GET')return reply({state:'invalid'},405);
 const url=new URL(request.url);
 try{
  if(url.pathname===ownershipPath+'/health')return reply({collections:await service.health()});
  if(url.pathname===ownershipPath+'/pair'){
   const id=url.searchParams.get('collection'),token=url.searchParams.get('tokenId'),block=url.searchParams.get('block');
   if(id!==mintId||!/^([1-9]\d{0,77})$/.test(token)||!/^([1-9]\d{0,19})$/.test(block))return reply({state:'invalid'},400);
   const result=await service.pair(id,token,block);
   return reply(result,result.state==='verified-pair'?200:503);
  }
  if(url.pathname===ownershipPath+'/stats'){
   const id=url.searchParams.get('collection');
   if(!id)return reply({state:'invalid'},400);
   const result=await service.stats(id);
   return reply(result,result.state==='indexed'?200:503);
  }
  if(url.pathname!==ownershipPath)return reply({state:'not-found'},404);
  const holder=url.searchParams.get('holder'),id=url.searchParams.get('collection');
  if(!id||!/^0x[0-9a-f]{40}$/i.test(holder||'')||/^0x0{40}$/i.test(holder))return reply({state:'invalid'},400);
  const result=await service.discover(id,holder);
  return reply(result,result.state==='candidate-only'?200:503);
 }catch{return reply({state:'unavailable'},503);}
}
