# Gen 0 shared artwork batch

Four Trench and Resident pairs minted on a disposable EVM. Both NFTs expose self-contained ERC-721 metadata. The Trench uses the cabinet’s v3 ground plan and the Resident uses the Gen 0 v2 portrait. The cabinet can also display a textured Trench relief. The on-chain image for this study is the plan.

The compiler splits the released artwork into reusable fragments. The contract stores each unique fragment once in immutable data pages. A design recipe references the fragments needed to reconstruct its SVG and JSON. Registering a recipe verifies both SHA-256 hashes. After both pools are frozen, one reservation per address assigns a seat. The last reservation fixes a future block. The reveal uses its hash to shuffle the two pools independently. Anyone can mint a revealed seat for its original holder.

## Results

The reproducible study seed samples four distinct IDs per cabinet from 4,000 candidates. Four mints issued eight NFTs. Every on-chain SVG and JSON record matched the released cabinet byte for byte after one Trench changed hands. Its Resident remained locked in its ERC-6551 account and control followed the Trench. The other three pairs retained their owners and controllers.

| Gas measured | Shared artwork batch | Original full-media contracts, same four pairs |
| --- | ---: | ---: |
| Four paired mint transactions | 1,012,896 | 2,748,883 |
| Complete run, including one transfer | 114,350,189 | 137,446,063 |

For these four pairs, deployment, artwork registration and sealing used 112,856,455 gas. Each paired mint used 253,224 gas. Reserving and minting averaged 332,271 gas per pair, with another 107,462 gas for the single batch reveal. The comparison includes setup on both sides. The original implementation deployed a fresh fixed-pair contract for each pair and issued directly to its caller. Only the shared batch has reservation and reveal steps. The numbers are local gas units and depend on the selected artwork.

The atlas stored 306,890 bytes in 22 pages and contains 59 unique fragments. The recipes reference 409,514 bytes in total. A separate offline sweep compiled the entire catalogue in groups of 32 and recovered all 4,000 Trench records and all 4,000 Resident records. The sweep checks byte identity. Only the four pairs in the receipt were minted.

## Reproduce

Use Node 22 or 24 from the `nft` directory. The pinned catalogue modules reproduce the Field release used by the public fixed-pair rehearsal.

```sh
npm ci --omit=optional --ignore-scripts
npm run check
npm test
npm run build
node rehearsal/batch/verify-cabinet.mjs
node rehearsal/batch/rehearse.mjs rehearsal/catalogue /tmp/shared-batch.json
node rehearsal/batch/compare-storage.mjs /tmp/shared-batch.json /tmp/full-media.json rehearsal/catalogue
node rehearsal/batch/build-gallery.mjs rehearsal/catalogue /tmp/shared-batch.json /tmp/full-media.json /tmp/gen0-batch.html
```

The receipt records every transaction, each assignment, the reveal block and the seed. The comparison links each design to its fixed-pair deployment, uploads and mint. To repeat the cabinet comparison using a Field checkout, pass its released `web` directory as the renderer source.

## Scope

BatchArt accepts chain 31337 and pools of 2–32 pairs. It closes artwork registration before seats open. Its block-hash reveal can be influenced by the block producer and expires after 256 blocks. This disposable rehearsal has no purchase mechanism. A public randomized drop still needs a randomness source and a recovery policy for missed reveals, plus a way to reference the same art pages across future batches.

[Published batch cabinet](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/gen0-batch.html) · [Verified fixed-pair mint on Robinhood testnet](https://explorer.testnet.chain.robinhood.com/tx/0x1442c1ce5ff0ce297ef9b62469e2ff05da51e9ff3f736d6b017083e3e208b8cd)
