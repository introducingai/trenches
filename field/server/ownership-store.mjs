import {reconcileSnapshot} from './ownership-projection.mjs';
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
 const store=ownershipStore({first:(sql,args)=>db.prepare(sql).get(...args),changes(sql,args){
  db.exec('BEGIN IMMEDIATE');
  try {
   const {changes}=db.prepare(sql).run(...args);
   if(changes){
    const identity=sql===insert?args.slice(0,2):args.slice(-3,-1);
    reconcileSnapshot(db,db.prepare('SELECT * FROM strata_ownership_snapshot WHERE chain_id=? AND contract=?').get(...identity));
   }
   db.exec('COMMIT');
   return changes;
  }catch(error){db.exec('ROLLBACK');throw error;}
 }});
 return {...store,discover(chain,contract,holder){
  const rows=db.prepare(`SELECT c.block_height,c.block_hash,a.token_id FROM strata_collection c
    LEFT JOIN strata_asset_owner a ON a.chain_id=c.chain_id AND a.contract=c.contract AND a.owner=?
    WHERE c.chain_id=? AND c.contract=? AND c.state='projected' ORDER BY length(a.token_id),a.token_id`)
    .all(holder.toLowerCase(),...key(chain,contract));
  if(!rows.length)return {state:'unavailable'};
  const {block_height:block,block_hash:blockHash}=rows[0];
  return {state:'candidate-only',block,blockHash,assets:rows.filter(r=>r.token_id!==null).map(r=>({
    state:'candidate',block,chainId:chain,contract:contract.toLowerCase(),tokenId:r.token_id,owner:holder.toLowerCase()
  }))};
 }};
}
export function d1OwnershipStore(binding){
 const db=binding.withSession?.('first-primary')??binding;
 return ownershipStore({first:(sql,args)=>db.prepare(sql).bind(...args).first(),changes:async(sql,args)=>(await db.prepare(sql).bind(...args).run()).meta.changes});
}
