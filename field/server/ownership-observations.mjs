// One shared limiter for the VM indexer, health endpoint and Genesis custody reads.
export function ownershipObservations(db,env,transport=fetch,clock=Date.now){
 const limit=Number(env.STRATA_OWNERSHIP_RPC_DAILY_LIMIT??1200);
 if(!Number.isSafeInteger(limit)||limit<0)throw Error('Invalid ownership RPC daily limit');
 const reserve=db.prepare(`INSERT INTO strata_rpc_usage(day,calls) VALUES (?,1)
 ON CONFLICT(day) DO UPDATE SET calls=calls+1 WHERE calls<?`);
 const tips=new Map();
 async function rpcFetch(url,options){
  const now=clock(),tip=JSON.parse(options.body).method==='eth_blockNumber';
  const cached=tips.get(url);
  if(tip && cached && now<cached.until)return (await cached.response).clone();
  if(!limit||!reserve.run(Math.floor(now/86400000),limit).changes)throw Error('Ownership RPC daily budget exhausted');
  const response=transport(url,options);
  if(!tip)return response;
  tips.set(url,{until:now+30000,response});
  try{return (await response).clone();}
  catch(error){tips.delete(url);throw error;}
 }
 const revision=(contract)=>db.prepare('SELECT revision FROM strata_collection WHERE chain_id=46630 AND contract=?').get(contract)?.revision??0;
 return {rpcFetch,revision,
  cached(contract,resident,id){
   const row=db.prepare('SELECT record FROM strata_pair_proof WHERE chain_id=46630 AND contract=? AND resident=? AND token_id=? AND observed_at>?').get(contract,resident,id,clock()-30000);
   return row && JSON.parse(row.record);
  },
  save(proof,expected){
   const contract=proof.pairContract.toLowerCase();
   const result=db.prepare(`INSERT OR REPLACE INTO strata_pair_proof
    SELECT 46630,?,?,?,?,?,?,?,?,? WHERE coalesce((SELECT revision FROM strata_collection WHERE chain_id=46630 AND contract=?),0)=?
    AND NOT EXISTS (SELECT 1 FROM strata_pair_proof WHERE chain_id=46630 AND contract=? AND token_id=?
     AND (length(block_height)>length(?) OR (length(block_height)=length(?) AND block_height>?)))`)
    .run(contract,proof.trench.tokenId,proof.residentContract.toLowerCase(),proof.desk,proof.holder,proof.block,proof.blockHash,clock(),JSON.stringify(proof),
     contract,expected,contract,proof.trench.tokenId,proof.block,proof.block,proof.block);
   return result.changes===1;
  }
 };
}
