// Called inside the same SQLite transaction as the legacy snapshot write.
export function reconcileSnapshot(db,row) {
 const {chain_id:chain,contract,revision,block_height:block,block_hash:hash}=row;
 const index=JSON.parse(row.record);
 if(index.state==='projected' && (index.chainId!==chain || index.contract!==contract ||
    index.block!==block || index.blockHash!==hash || !Array.isArray(index.assets))) throw Error('Checkpoint column mismatch');
 db.prepare('INSERT INTO strata_collection VALUES (?,?,?,?,?,?) ON CONFLICT(chain_id,contract) DO UPDATE SET revision=excluded.revision,state=excluded.state,block_height=excluded.block_height,block_hash=excluded.block_hash')
   .run(chain,contract,revision,index.state,block,hash);
 db.prepare('DELETE FROM strata_asset_owner WHERE chain_id=? AND contract=?').run(chain,contract);
 db.prepare('DELETE FROM strata_pair_proof WHERE chain_id=? AND contract=?').run(chain,contract);
 if(index.state==='invalidated')return;
 const write=db.prepare('INSERT INTO strata_asset_owner VALUES (?,?,?,?)');
 for(const {tokenId,owner} of index.assets){
  if(typeof tokenId!=='string'||!/^(0|[1-9]\d{0,77})$/.test(tokenId)||BigInt(tokenId)>=2n**256n||
     !/^0x[0-9a-f]{40}$/i.test(owner)||/^0x0{40}$/i.test(owner))throw Error('Invalid snapshot asset');
  write.run(chain,contract,tokenId,owner.toLowerCase());
 }
}
