// Optional rebuildable projection. Never used as proof of current ownership.
export function localGenesisArchiveStore(db){
 db.exec(`CREATE TABLE IF NOT EXISTS genesis_archive_observations_v1 (
 chain_id TEXT NOT NULL, contract TEXT NOT NULL, token_id TEXT NOT NULL,
 block_number TEXT NOT NULL, block_hash TEXT NOT NULL, observed_at INTEGER NOT NULL,
 profile_json TEXT NOT NULL,
 PRIMARY KEY(chain_id,contract,token_id,block_hash)
 )`);
 const put=db.prepare(`INSERT INTO genesis_archive_observations_v1 VALUES(?,?,?,?,?,?,?)
 ON CONFLICT(chain_id,contract,token_id,block_hash) DO UPDATE SET observed_at=excluded.observed_at,profile_json=excluded.profile_json`);
 const prune=db.prepare(`DELETE FROM genesis_archive_observations_v1 WHERE chain_id=? AND contract=? AND token_id=? AND block_hash NOT IN (SELECT block_hash FROM genesis_archive_observations_v1 WHERE chain_id=? AND contract=? AND token_id=? ORDER BY observed_at DESC,block_hash DESC LIMIT 4)`);
 const get=db.prepare('SELECT * FROM genesis_archive_observations_v1 WHERE chain_id=? AND contract=? AND token_id=? AND block_hash=?');
 return {
  save(profile,now=Date.now()){
   const {identity:i,observation:o}=profile;
   if(profile.schema!=='strata/genesis-archive-prototype/1'||profile.verification!=='commitment-and-render-consistency-only'||String(i.chainId)!=='46630'||!/^0x[0-9a-f]{40}$/i.test(i.contract)||!(/^[1-9][0-9]*$/).test(String(i.tokenId))||!(/^[0-9]+$/).test(String(o.block))||!/^0x[0-9a-f]{64}$/i.test(o.blockHash)||!Number.isSafeInteger(now))throw Error('Invalid archive observation');
   const payload=JSON.stringify(profile);
   if(Buffer.byteLength(payload)>4*1024*1024)throw Error('Archive observation too large');
   const key=[String(i.chainId),i.contract.toLowerCase(),String(i.tokenId)];
   db.exec('SAVEPOINT genesis_archive_save');
   try{
    put.run(...key,String(o.block),o.blockHash.toLowerCase(),now,payload);
    prune.run(...key,...key);
    db.exec('RELEASE genesis_archive_save');
   }catch(error){db.exec('ROLLBACK TO genesis_archive_save');db.exec('RELEASE genesis_archive_save');throw error;}
  },
  at(chain,contract,token,blockHash){
   const row=get.get(String(chain),contract.toLowerCase(),String(token),blockHash.toLowerCase());
   return row?{state:'cached-observation',observedAt:row.observed_at,profile:JSON.parse(row.profile_json)}:null;
  }
 };
}
