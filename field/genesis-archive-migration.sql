CREATE TABLE IF NOT EXISTS genesis_archive_observations_v1 (
 chain_id TEXT NOT NULL,
 contract TEXT NOT NULL,
 token_id TEXT NOT NULL,
 block_number TEXT NOT NULL,
 block_hash TEXT NOT NULL,
 observed_at INTEGER NOT NULL,
 profile_json TEXT NOT NULL,
 PRIMARY KEY(chain_id,contract,token_id,block_hash)
);
