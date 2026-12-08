# Strata 0x Carrier paired mint · trench-bound rehearsal

The current [Strata text profile](STRATA-TEXT.md) keeps the exact brief, halfway rule, winning art and creator credit readable from the chain after a sale. It extends the [paired v2 proof](STRATA.md) and its rotatable witness quorum.

One free opening issues ERC-721 trench token **1**, representing field study **0003**, and resident token **1**, representing that study’s Billposter. This fixed specimen lets a reviewer reproduce a sale, inspect both titles, and recover the wall at birth and after two signed impressions.

[Interactive reader and Robinhood testnet wallet](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/pair) · [Ownership, token and mint design](DESIGN.md) · [Trait sheet and rarity census](traits/README.md) · [Wallet-bound alternative](../field/PAIR-PROFILE.md)

The [round-to-wall review](PRESS-REVIEW.md) covers the playable original-kit game, field archive, updated recipe-backed NFT, bounded runner and independent reader study.

## Reproduce the reference line

Run `npm ci`, `npm run check`, `npm run build` and `npm test` in this directory. The build emits ABI and bytecode for StrataTextPair, RecipePressV2 and FieldWitnesses. Read the [audit scope, inherited contracts and build manifest](AUDIT-SCOPE.md) for the dependency tree and reproducibility procedure.

The normal CLI is `npm run deploy:testnet -- --broadcast`. It pins the current line and requires a separately configured test signer, witness roster and chain 46630. [Deployment details](STRATA-TEXT.md)

The original browser proof at `/pair` and older recorded fixtures represent the historical paired specimen. Its deterministic local images and addresses can still be regenerated using its original tests. The original `scripts/deploy-testnet.mjs` remains an explicitly historical utility. Marketplace acceptance on a supported production chain requires separate verification.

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
