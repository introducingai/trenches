# CSC paired mint · trench-bound rehearsal

The current [Strata text profile](STRATA-TEXT.md) keeps the exact brief, halfway rule, winning art and creator credit readable from the chain after a sale. It extends the [paired v2 proof](STRATA.md) and its rotatable witness quorum.

One free opening issues ERC-721 trench token **1**, representing field study **0003**, and resident token **1**, representing that study’s Billposter. This fixed specimen lets a reviewer reproduce a sale, inspect both titles, and recover the wall at birth and after two signed impressions.

[Interactive reader and Robinhood testnet wallet](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/pair) · [Ownership, token and mint design](DESIGN.md) · [Trait sheet and rarity census](traits/README.md) · [Wallet-bound alternative](../field/PAIR-PROFILE.md)

The [round-to-wall review](PRESS-REVIEW.md) covers the playable original-kit game, field archive, updated recipe-backed NFT, bounded runner and independent reader study.

## Reproduce the proof

From this directory with Node 22 or later, run `npm ci`, `npm run check` and `npm test`. Tests create a local EVM, install the ERC-6551 standard’s exact singleton runtime at its canonical address, open one pair, record a print, transfer the trench and record a second print. Every historical image must reproduce its original SHA-256 and every state commitment must independently recompute. To regenerate the web reader’s fixtures, run `EXPORT_PAIR_PROOF=1 npm test`. Test keys exist only inside the local EVM. The site’s recorded account addresses, hashes and artworks come from this local run.

The optional browser flow deploys with a connected wallet on chain 46630. It checks the registry runtime against the published ERC-6551 runtime before a write. The deployment and the free pair mint use separate transactions. The browser test assigns both roles in a print to its connected wallet. The automated local test exercises three different people. The public testnet requires a funded test wallet and the canonical registry on the selected RPC. Successful onchain minting shows both token addresses on the trench record. An OpenSea listing requires a separate supported-mainnet release.

For the CLI, set `TRENCH_TEST_SIGNER` privately in the runtime and run `npm run deploy:testnet`. Optional variables are `TRENCH_TEST_RPC`, `TRENCH_TEST_MAKER` and `TRENCH_TEST_PAIR`. The CLI outputs the pending contract address before waiting for deployment. Use that address to resume an existing rehearsal. Each state includes the artist’s original vector plates and a compact print recipe. The free fixture binds action evidence to explicitly labeled demonstration briefs. External Cut Room receipts, commercial rights and a production reveal are release work.

## Read one edition without the site

| Call | Result |
| --- | --- |
| `resident()`, `desk()`, `resident.ownerOf(1)` | Resident collection, trench account, and its custody of resident token 1 |
| `birth()`, `engineHash()`, `rightsHash()` | Genesis commitment, immutable renderer binding, and hash of the rights statement |
| `stateCount(1)`, `transition(1,n)` | Count including birth at index zero. Each later index stores maker, authorizing holder, round, recipe, evidence, nonce, deadline and commitment chain |
| `render(1,n)` | Standalone SVG bytes for any historical state |
| `tokenURI(1)` on either collection | Base64 JSON and nested SVG with birth traits and partner addresses. The trench additionally reports wall impressions |
| `renderer()` → `plan()`, `portrait()`, `trenchTraits()`, `residentTraits()` → `read(pointer)` | Independently retrievable original art and metadata bytes from contract code on the same chain |

The contract gates the specimen to local chain 31337 and Robinhood testnet 46630. Rendered states survive changes of trench ownership. The local transfer test also confirms that the outgoing owner loses authority. Token balances never grant votes, rarity or a signature on someone else’s behalf.
