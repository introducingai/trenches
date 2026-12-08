import {ownershipService} from './ownership-service.mjs';
export const ownershipPath='/api/ecosystem/ownership';
export function configuredOwnership(env,store,fetcher=fetch){
 const registrations=[];
 if(env.STRATA_INDEX_ENABLED==='true'&&env.STRATA_GENESIS_TRENCH&&/^0x[0-9a-f]{40}$/i.test(env.STRATA_GENESIS_TRENCH)&&/^\d+$/.test(env.STRATA_GENESIS_DEPLOYMENT_BLOCK||'')&&env.STRATA_GENESIS_RPC_URL){
  registrations.push({id:'genesis',chainId:46630,address:env.STRATA_GENESIS_TRENCH,deploymentBlock:env.STRATA_GENESIS_DEPLOYMENT_BLOCK});
 }
 return ownershipService({store,registrations,rpcFor:()=>async(method,params)=>{
  const url=new URL(env.STRATA_GENESIS_RPC_URL);if(url.protocol!=='https:')throw Error('RPC configuration');
  async function read(endpoint){
  const r=await fetcher(endpoint,{method:'POST',redirect:'manual',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('RPC unavailable');const data=await r.json();if(data.id!==1||data.error||data.result==null)throw Error('RPC response');return data.result;
  }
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
