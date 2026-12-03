// Apply the additive migration before enabling this optional projection.
export function d1GenesisArchiveStore(db){
 return {
  async save(profile,now=Date.now()){
   const i=profile.identity,o=profile.observation;
   if(profile.schema!=='strata/genesis-archive-prototype/1'||profile.verification!=='commitment-and-render-consistency-only'||String(i.chainId)!=='46630'||!/^0x[0-9a-f]{40}$/i.test(i.contract)||!(/^[1-9][0-9]*$/).test(String(i.tokenId))||!(/^[0-9]+$/).test(String(o.block))||!/^0x[0-9a-f]{64}$/i.test(o.blockHash)||!Number.isSafeInteger(now))throw Error('Invalid archive observation');
   const payload=JSON.stringify(profile);
   if(new TextEncoder().encode(payload).length>1024*1024)throw Error('Archive observation too large');
   const key=[String(i.chainId),i.contract.toLowerCase(),String(i.tokenId)];
   await db.batch([
    db.prepare('INSERT INTO genesis_archive_observations_v1 (chain_id,contract,token_id,block_number,block_hash,observed_at,profile_json) VALUES(?,?,?,?,?,?,?) ON CONFLICT(chain_id,contract,token_id,block_hash) DO UPDATE SET observed_at=excluded.observed_at,profile_json=excluded.profile_json').bind(...key,String(o.block),o.blockHash.toLowerCase(),now,payload),
    db.prepare('DELETE FROM genesis_archive_observations_v1 WHERE chain_id=? AND contract=? AND token_id=? AND block_hash NOT IN (SELECT block_hash FROM genesis_archive_observations_v1 WHERE chain_id=? AND contract=? AND token_id=? ORDER BY observed_at DESC,block_hash DESC LIMIT 4)').bind(...key,...key)
   ]);
  }
 };
}
