CREATE TABLE IF NOT EXISTS strata_ownership_snapshot (
  chain_id INTEGER NOT NULL,
  contract TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  block_height TEXT NOT NULL,
  block_hash TEXT NOT NULL,
  record TEXT NOT NULL,
  PRIMARY KEY (chain_id, contract)
);
