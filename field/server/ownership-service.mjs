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
   const row=await store.load(r.chainId,r.address);
   if(row?.index.state!=='projected')return {state:'unavailable'};
   return {state:'candidate-only',block:row.index.block,blockHash:row.index.blockHash,assets:discoverCandidates(row.index,holder)};
  },
  async health(){
   return Promise.all([...registry].map(async([id,r])=>{
    try{
     const row=await store.load(r.chainId,r.address);
     const block=row?.index.block??null;
     let lag=null;
     let observedAt=null;
     if(block!==null){
      try{
       const tip=BigInt(await rpcFor(r)('eth_blockNumber',[]));
       if(tip>=BigInt(block))lag=(tip-BigInt(block)).toString();
      }catch{
       const observed=row?.index.proof?.block;
       if(observed && BigInt(observed)>=BigInt(block)){
        lag=(BigInt(observed)-BigInt(block)).toString();
        observedAt=row.index.observedAt;
       }
      }
     }
     return {id,chainId:r.chainId,contract:r.address,state:row?.index.state??'not-indexed',block,lag,observedAt};
    }
    catch{return {id,chainId:r.chainId,state:'unavailable',block:null};}
   }));
  }
 };
}
