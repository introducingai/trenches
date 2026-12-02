import {syncOwnership} from './ownership-sync.mjs';
export async function refreshOwnership(store,registration,rpc,options){
 const previous=await store.load(registration.chainId,registration.address);
 const checkpoint=previous?.index.state==='projected'?previous.index:null;
 let index;
 try{index=await syncOwnership(registration,rpc,{...options,previous:checkpoint});}
 catch(error){
  if(!checkpoint||error.code!=='CHECKPOINT_REORG')throw error;
  // Invalidate the orphaned checkpoint before rebuilding; never expose it as current.
  if(!await store.invalidate(registration.chainId,registration.address,previous.revision))return {state:'conflict'};
  return {state:'rebuild-required'};
 }
 if(checkpoint&&BigInt(index.block)<BigInt(checkpoint.block))throw Error('Snapshot regression');
 if(checkpoint&&index.block===checkpoint.block&&index.blockHash===checkpoint.blockHash)return {state:'unchanged',index:previous.index};
 if(!await store.commit(index,previous?.revision??0))return {state:'conflict'};
 return {state:'updated',index};
}
