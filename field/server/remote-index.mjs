import {allowedIndexTrigger} from './index-trigger.mjs';
import {d1OwnershipStore} from './ownership-store.mjs';

export async function remoteIndex(request,env) {
  if(env.STRATA_INDEX_ENABLED!=='true') return new Response(null,{status:503});
  const store=d1OwnershipStore(env.DB);
  const contract=env.STRATA_GENESIS_TRENCH.toLowerCase();
  const row=await store.load(46630,contract);
  const revision=row?.revision??0;
  const index=row?.index;
  if(request.method==='GET'){
    const checkpoint=index?.state==='projected' ? {state:index.state,chainId:index.chainId,contract,block:index.block,blockHash:index.blockHash,assets:index.assets} : null;
    return Response.json({revision,checkpoint},{headers:{'cache-control':'no-store'}});
  }
  if(request.method!=='POST') return new Response(null,{status:405});
  if(!request.headers.has('x-strata-identity')) return new Response(null,{status:403});
  const raw=await request.text();
  if(raw.length>32000) return new Response(null,{status:413});
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),b=>b.toString(16).padStart(2,'0')).join('');
  if(!await allowedIndexTrigger(request,digest,index?.signingKeys))return new Response(null,{status:403});
  const data=JSON.parse(raw);
  if(data.revision!==revision)return Response.json({state:'conflict'},{status:409});
  if(data.reorg && row){
    return Response.json({state:await store.invalidate(46630,contract,revision)?'rebuild-required':'conflict'});
  }
  const next=data.index,proof=data.proof;
  if(next?.contract!==contract || next.chainId!==46630 || next.state!=='projected' ||
     !/^\d+$/.test(next.block) || BigInt(next.block)<BigInt(index?.block??env.STRATA_GENESIS_DEPLOYMENT_BLOCK) ||
     proof?.pairContract?.toLowerCase()!==contract || proof.residentContract?.toLowerCase()!==env.STRATA_GENESIS_RESIDENT.toLowerCase() ||
     !/^\d+$/.test(proof.block) || BigInt(proof.block)<BigInt(next.block)) return new Response(null,{status:422});
  const snapshot={...next,proof,observedAt:Date.now(),signingKeys:{until:Date.now()+86400000,keys:data.keys}};
  if(!await store.commit(snapshot,revision))return Response.json({state:'conflict'},{status:409});
  return Response.json({state:'updated',block:next.block,observedTip:proof.block});
}
