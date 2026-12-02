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
    try{const row=await store.load(r.chainId,r.address);return {id,chainId:r.chainId,state:row?.index.state??'not-indexed',block:row?.index.block??null};}
    catch{return {id,chainId:r.chainId,state:'unavailable',block:null};}
   }));
  }
 };
}
