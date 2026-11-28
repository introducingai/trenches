# A SupplyStudy auction can commission one field round

This opt-in bridge connects one operator’s local SupplyStudy deployment and one local field database. The contract uses free study credits and 15-minute auction slots. A winning bid names a brief. After the auction closes, the contract’s settlement burns the winning credits. Importing that transaction reserves the winning brief for the next locally opened press round. A visitor’s submitted ranking produces the played-round receipt.

## Operator setup

Start the field with a persistent data directory and both flags enabled. Run the following from the field project directory.

```sh
TRENCHES_DATA_DIR=/absolute/path/to/field-data TRENCHES_LOCAL=1 TRENCHES_SUPPLY_STUDY=1 node server/index.mjs
```

Use a trusted local deployment of the repository’s `evm/SupplyStudy.sol`. Keep a separate operator manifest that pins its chain ID, contract address, runtime bytecode hash, RPC, confirmation threshold and field database. Obtain the address from the local deployment receipt and the runtime hash by hashing the deployed bytes using Ethereum Keccak-256 after checking the deployment. The deployment embeds its epoch in the runtime, so use the hash of that instance. The RPC must support historical reads at the settlement block. The following shows the expected JSON fields with placeholders.

```json
{
  "chainId": "31337",
  "contract": "<local SupplyStudy address>",
  "codeHash": "<0x-prefixed Keccak-256 runtime hash>",
  "rpcUrl": "http://127.0.0.1:8545",
  "deploymentBlock": 1,
  "confirmations": 2,
  "fieldDatabase": "/absolute/path/to/field-data/field.sqlite"
}
```

Set `deploymentBlock` to the contract creation block. To deliver settlements automatically, run the watcher alongside the field with the same SQLite path. The RPC must support the finalized block tag. The watcher verifies each log against its receipt and historical slot state, then commits the queue entries and cursor together. It resumes from that cursor after restart. Use one settlement per transaction. The pinned witness verifier rejects ambiguous batch receipts. A verification failure stops the watcher before it advances the cursor and leaves the affected range available for inspection. Append `--once` to catch up through the current finalized block and exit.

```sh
node evm/watch-supply.mjs DEPLOYMENT.json
```

The published [sponsored replay](/press?study=supply) uses a local chain. Its [regeneration instructions](SPONSORED-REPLAY.md) also cover the two-witness Strata checkpoint.

For a manual import, run the existing local auction through settlement. The winning brief indices in contract order are the first three entries of `web/commission-briefs.mjs`. Once the settlement reaches the configured depth, the operator can queue the transaction using the EVM package’s installed dependencies. The importer uses read-only RPC calls. The two-confirmation minimum is a local rehearsal rule. The RPC and the field SQLite file are the operator’s trust boundary.

```sh
node evm/import-supply.mjs queue DEPLOYMENT.json SETTLEMENT_TX
```

The importer checks the canonical block, event emitter, deployed code, closed slot, winning patron, brief and amount. Reimporting the same transaction reports its existing game association. The local press takes the earliest queued auction at round creation and writes its game ID in the same database transaction. That association survives abandonment, ballot expiry, and server restarts. Each operator should retain the same database and its backups. A fresh database represents a separate rehearsal.

## Verify a played round

Open the local press and rank three papers. Save the JSON from `/api/press/results/GAME_UUID` to `RESULT.json` and verify it against the same local field and deployment.

```sh
node evm/import-supply.mjs verify DEPLOYMENT.json RESULT.json
```

Verification re-reads the chain, proves which stored game consumed the auction, checks the complete field receipt SHA-256, regenerates the four prints, and replays the vote. A queued auction or an opened, abandoned ballot has no played result. This release has no hosted importer. To run the two-auction integration fixture and the existing pair and auction suite, run `npm test` inside `evm/`.

## Observe one free-credit week

The seven-day report reads the same auction contract and the same field database. An operator and independently recruited readers need access to a privately operated test chain and its field. Give each person a separate study wallet with test gas. Keep the operator and all automated QA outside the participant roster. Obtain consent to count the wallet and keep the identities and roster private. The established public press has no auction importer.

Before bidding starts, freeze a cohort JSON file containing the integer `firstSlot`, `fromBlock` (the deployment block), and `wallets` (one distinct address per participant). The cohort spans 672 consecutive 15-minute slots. With the field using its ordinary verified import/settle workflow, run the following from the field directory.

```sh
node evm/supply-week.mjs DEPLOYMENT.json COHORT.json
```

The read-only report gives bidding activity, wallets returning on another study day, settlements, queued and abandoned/open games, and played games whose receipt and artwork independently verify. It includes separately counted outside bids and prints aggregate counts without wallet addresses. The confirmed block and hash pin the chain observations. Field completion comes from the operator’s database at reporting time. A late settlement or late ballot can update the delivery count after the bidding window closes. Preserve the dated output and frozen roster. Free credit measures a willingness to participate under these terms. Any proposal about a paid token needs separate evidence.
