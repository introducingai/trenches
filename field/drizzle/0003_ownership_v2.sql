CREATE TABLE strata_collection (
 chain_id INTEGER NOT NULL, contract TEXT NOT NULL, revision INTEGER NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('projected','invalidated')),
 block_height TEXT NOT NULL, block_hash TEXT NOT NULL,
 PRIMARY KEY(chain_id,contract)
) WITHOUT ROWID;
CREATE TABLE strata_asset_owner (
 chain_id INTEGER NOT NULL, contract TEXT NOT NULL, token_id TEXT NOT NULL, owner TEXT NOT NULL,
 PRIMARY KEY(chain_id,contract,token_id),
 FOREIGN KEY(chain_id,contract) REFERENCES strata_collection(chain_id,contract)
) WITHOUT ROWID;
CREATE INDEX strata_holder ON strata_asset_owner(chain_id,contract,owner);
CREATE TABLE strata_pair_proof (
 chain_id INTEGER NOT NULL, contract TEXT NOT NULL, token_id TEXT NOT NULL, resident TEXT NOT NULL,
 desk TEXT NOT NULL, holder TEXT NOT NULL, block_height TEXT NOT NULL, block_hash TEXT NOT NULL,
 observed_at INTEGER NOT NULL, record TEXT NOT NULL,
 PRIMARY KEY(chain_id,contract,token_id)
) WITHOUT ROWID;
CREATE TABLE strata_rpc_usage (day INTEGER PRIMARY KEY, calls INTEGER NOT NULL);
