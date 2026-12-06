import {refreshOwnership} from './ownership-refresh.mjs';
import {discoverCandidates} from './ownership-index.mjs';
export function ownershipService({store,registrations,rpcFor}){
 const registry=new Map(registrations.map(r=>[r.id,Object.freeze({...r})]));
 if(registry.size!==registrations.length)throw Error('Duplicate collection');
 return {
  async refresh(id,options){
   const r=registry.get(id);if(!r)throw Error('Unknown collection');
   return refreshOwnership(store,r,rpcFor(r),options);
  },
  async discover(id,holder){
   const r=registry.get(id);if(!r)return {state:'not-configured'};
   if(store.discover)return store.discover(r.chainId,r.address,holder);
   const row=await store.load(r.chainId,r.address);
   if(row?.index.state!=='projected')return {state:'unavailable'};
   return {state:'candidate-only',block:row.index.block,blockHash:row.index.blockHash,assets:discoverCandidates(row.index,holder)};
  },
  async stats(id){
   const registration=registry.get(id);
   if(!registration)return {state:'not-configured'};
   const row=await store.load(registration.chainId,registration.address);
   const index=row?.index;
   if(index?.state!=='projected')return {state:index?.state??'not-indexed'};
   const owners=new Set();
   const tokens=new Set();
   if(index.chainId!==registration.chainId || index.contract!==registration.address.toLowerCase() ||
      !/^0x[0-9a-f]{64}$/i.test(index.blockHash) || !/^\d+$/.test(index.block) || !Array.isArray(index.assets))throw Error('Invalid snapshot');
   for(const asset of index.assets){
    if(!/^(0|[1-9]\d*)$/.test(asset.tokenId) || tokens.has(asset.tokenId) ||
       !/^0x[0-9a-f]{40}$/i.test(asset.owner) || /^0x0{40}$/i.test(asset.owner))throw Error('Invalid indexed asset');
    owners.add(asset.owner.toLowerCase());
    tokens.add(asset.tokenId);
   }
   return {state:'indexed',collection:id,chainId:index.chainId,contract:index.contract,block:index.block,
    blockHash:index.blockHash,observedAt:index.observedAt??null,outstandingTrenches:tokens.size,distinctHolderAddresses:owners.size};
  },
  async health(){
   return Promise.all([...registry].map(async([id,r])=>{
    try{
     const row=await store.load(r.chainId,r.address);
     const block=row?.index.block??null;
     let lag=null;
     let observedAt=null, observationSource=null;
     if(block!==null){
      try{
       const tip=BigInt(await rpcFor(r)('eth_blockNumber',[]));
       if(tip>=BigInt(block)){lag=(tip-BigInt(block)).toString();observedAt=Date.now();observationSource='live-rpc';}
      }catch{
       const observed=row?.index.proof?.block;
       if(observed && BigInt(observed)>=BigInt(block)){
        lag=(BigInt(observed)-BigInt(block)).toString();
        observedAt=row.index.observedAt??null;
        observationSource='authenticated-cache';
       }
      }
     }
     const freshness=lag===null?'unknown':BigInt(lag)>=300n?'stale':observationSource==='live-rpc'?'fresh':!Number.isFinite(observedAt)?'unknown':Date.now()-observedAt>=900000?'stale':'unknown';
     return {id,chainId:r.chainId,contract:r.address,state:row?.index.state??'not-indexed',block,lag,observedAt,observationSource,freshness};
    }
    catch{return {id,chainId:r.chainId,state:'unavailable',block:null};}
   }));
  }
 };
}
