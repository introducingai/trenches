const select='SELECT revision, block_height, block_hash, record FROM strata_ownership_snapshot WHERE chain_id=? AND contract=?';
const insert='INSERT INTO strata_ownership_snapshot (chain_id,contract,revision,block_height,block_hash,record) VALUES (?,?,1,?,?,?) ON CONFLICT(chain_id,contract) DO NOTHING';
const invalidate='UPDATE strata_ownership_snapshot SET revision=revision+1, record=? WHERE chain_id=? AND contract=? AND revision=?';
const update='UPDATE strata_ownership_snapshot SET revision=revision+1,block_height=?,block_hash=?,record=? WHERE chain_id=? AND contract=? AND revision=?';
function key(chainId,contract){
 if(!Number.isSafeInteger(chainId)||chainId<1||!/^0x[0-9a-f]{40}$/i.test(contract))throw Error('Invalid collection');
 return [chainId,contract.toLowerCase()];
}
export function ownershipStore(driver){
 return {
  async load(chainId,contract){
   const row=await driver.first(select,key(chainId,contract));
   if(!row)return null;
   const index=JSON.parse(row.record);
   if(index.state==='projected' && (String(row.block_height)!==index.block || row.block_hash!==index.blockHash || index.chainId!==chainId || index.contract!==contract.toLowerCase()))throw Error('Checkpoint column mismatch');
   return {revision:row.revision,index};
  },
  async invalidate(chainId,contract,revision){
   return (await driver.changes(invalidate,[JSON.stringify({state:'invalidated'}),...key(chainId,contract),revision]))===1;
  },
  async commit(index,expectedRevision=0){
   const k=key(index.chainId,index.contract);
   if(index.state!=='projected'||!/^\d+$/.test(index.block)||!/^0x[0-9a-f]{64}$/i.test(index.blockHash)||!Array.isArray(index.assets)||!Number.isSafeInteger(expectedRevision)||expectedRevision<0)throw Error('Invalid projection');
   const payload=[index.block,index.blockHash,JSON.stringify(index)];
   return (await driver.changes(expectedRevision===0?insert:update,expectedRevision===0?[...k,...payload]:[...payload,...k,expectedRevision]))===1;
  }
 };
}
export function localOwnershipStore(db){
 return ownershipStore({first:(sql,args)=>db.prepare(sql).get(...args),changes:(sql,args)=>Number(db.prepare(sql).run(...args).changes)});
}
export function d1OwnershipStore(binding){
 const db=binding.withSession?.('first-primary')??binding;
 return ownershipStore({first:(sql,args)=>db.prepare(sql).bind(...args).first(),changes:async(sql,args)=>(await db.prepare(sql).bind(...args).run()).meta.changes});
}
