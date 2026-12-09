# The Trenches public mint candidate

A buyer can reserve and receive a Trench with an ordinary ERC-721 wallet. They may optionally register an ML-DSA-65 public key at purchase or after delivery. Each confirmed pair has a transferable OpenZeppelin ERC-721, a locked Resident in the Trench’s ERC-6551 Desk, and an immutable Strata 0.3 ground. The reviewed release must name the final network, art resolution and digest, rights, supply, price, treasury, reservation close, and refund deadline. Samples 2 and 3 are original Field study designs rendered at 192 px for engineering tests.

## What a collector receives

1. Call payable `reserve()` from the receiving wallet before the fixed close with exactly `price()`. The transaction emits a one-based seat. Buyers who want a permanent birth commitment can instead call `reserve(bytes)` with their 1,952-byte raw FIPS 204 ML-DSA-65 public key. Its SHA-256 goes into the reservation and, on ordinary delivery, into the mint record. Passing empty bytes also reserves a seat with zero commitment. Each reservation is bound to the paying wallet, including contract wallets.
2. After the precommitted evmnet drand round, anyone can submit `reveal(signature)`. The on-chain verifier authenticates the exact round. Anyone can then call `assign(count)` in groups of 1–64 and `mint(seat)` for each assigned seat. These last three calls may be paid by a keeper. Every paid seat gets one unique design from each cabinet regardless of who finalizes. Partial sales draw from the whole sealed cabinet. Unsold seats can never be reserved or minted after closing.
3. If the designated receiver cannot accept a safe NFT delivery, the reserving wallet may call `nominateDelivery(seat, buyerAddress)`. The nominee calls `acceptDelivery(seat)` from their wallet, or opts in with `acceptDelivery(seat, rawBuyerPublicKey)`. The payer can clear or replace the nomination before delivery. The ground retains both the original payer and actual recipient. The recipient chooses their own enrollment even when the original payer registered a different key. All pair state, including Resident creation, rolls back on receiver rejection.
4. If no one submits a valid proof by `refundAt()`, the original payer can call `refund(seat, refundAddress)` once. A successful reveal enables delivery and closes this refund path. `withdraw()` sends only the value of successfully minted seats to the fixed treasury. A failed receive can be retried, redirected through nomination, or retried after the wallet learns to accept ERC-721. A buyer who loses control of the reserving wallet and cannot receive the NFT has no administrative recovery.
5. Normal approvals, sales and safe transfers work. A transfer to a different wallet clears the active PQ key commitment. A current owner can add or replace their key at any time with `enrollCurrentKey(id, rawKey)`. This call requires the full public key and the owner’s wallet signature. Self-transfers preserve the active commitment. `mintKeyCommitment` always reflects the recipient’s original choice, including zero for an ordinary mint. Later enrollment leaves the immutable ground and art hash intact. Public-key registration checks the length and commits to the octets. Proof of possession, PQ-signed transfers, a distinct recovery key and PQ-02’s buyer-claims condition are outside this immutable release. The ordinary wallet and chain control ownership today. The [proposed opt-in vault](./vault-design.md) would add ML-DSA-65 checks only for collectors who transfer an NFT into its custody. It is a design for later review.
6. Each Resident remains locked to its own Desk; the Desk follows the current Trench holder. The Trench rejects transfers into the collection, Resident and recognized local Desks. External wallets, fresh addresses and accounts with third-party controllers can have arbitrary custody policies. The protocol does not resolve all indirect beneficial-ownership cycles. Production acceptance must cover contract receivers, contract-wallet controllers, and the marketplace route intended for the sale.

## Rebuild and recover the work

For the developer tests that generate disposable optional keys, use Node 24.12 or later with ML-DSA-65 support. From the repository root:

```sh
npm --prefix nft ci --ignore-scripts
npm --prefix field ci --ignore-scripts
node nft/launch/compile.mjs
node --test nft/test/public-strata-mint.mjs
npm --prefix nft run check
npm --prefix nft test
node nft/scripts/recover-public-mint.mjs RPC_URL COLLECTION TOKEN_ID FINALIZED_BLOCK recovered.png
```

A zero birth commitment means the buyer skipped optional enrollment. The recovering reader establishes token existence from the mint, independently of the key. The recovery CLI replays the PNG identity operation, checks the submitted section, all seven reader parts, descriptor runtime hash, dependency manifest, rights, policy, tokenURI, mint key, matrix commitment and pinned block hash. It works without the website or the source PNG. Every call to `partAt` returns at most 4,096 bytes. Each image occupies up to 64 immutable STOP-prefixed code pages and at most 262,144 bytes. Ground depth is 0. The action policy is `trenches/genesis-ground/1`; its parameters are standard ABI encoding of `(address payer,bytes32 mintKey,uint16 trenchDesign,uint16 residentDesign,bytes32 catalogueHash,address mintRecipient)`. Metadata returns a base64 PNG independently for the Trench and paired Resident. Collection level layer settlement is outside this ground-only implementation.

The art manifest records both the original Field SVG and the exact PNG SHA-256. `node nft/launch/art/build.mjs` regenerates the local study PNGs from `trenchPlate(id,3)` and `residentPlate(id)` with Inkscape and ImageMagick. Artist approval binds the actual final bytes and rights. Identical source geometry can rasterize differently under other font or graphics builds.

The deterministic draw operates independently for Trench (kind 0) and Resident (kind 1). Let i be the zero-based assignment position and w the cabinet size minus i. Sample the uint256 Keccak of ABI-encoded (bytes32 seed,uint8 kind,uint16 i). Reject values below 2^256 modulo w; for retries append an incrementing uint256 starting at 1. Use i + hash modulo w as the index to draw from the remaining suffix of the original upload order, and exchange the selected element with i. The contract stores only modified positions. The seed is the Keccak of standard ABI encoding (uint256 chainId,address collection,bytes32 sealedCatalogueHash,uint16 reserved,bytes32 drandRandomness).

## Pinned Robinhood preflight

The [simulation report](./robinhood-preflight.json) records 17 successful calls against block 162395757 on chain 46630. The canonical ERC-6551 registry runtime matched, four study PNGs registered, the catalogue sealed and the collection deployed in simulated state. An ordinary reservation returned a zero commitment; an opted-in reservation returned the SHA-256 of the supplied public key. Collection creation used 9,446,351 simulated gas. The calls ran in sequence on the same new collection, so their reservation gas also reflects different initial storage. No transaction was broadcast. The report stops at reservation; pair delivery, custody and transfer were exercised on the separate local EVM run. Reproduce with `node nft/launch/simulate-robinhood.mjs 162395757` against an archival RPC, or omit the block for a fresh snapshot. Set `TRENCHES_TESTNET_RPC_URL` to choose a supporting endpoint.

## Robinhood rehearsal with a dedicated testnet payer

`robinhood.mjs` only reads chain 46630, compiles pinned sources, checks the canonical ERC-6551 registry and estimates the next explicit transaction. It writes unsigned calldata. Use a dedicated testnet payer in a local Foundry keystore (or another reviewable wallet). No previous project wallet or steward key participates. Review the calldata, expected signer, target, value and estimate before each wallet submission.

Create your own JSON config outside the repository. Start with `rpc`, `payer` (your dedicated testnet address), and `artManifest` (absolute path to the approved manifest). Add the remaining fields as the sequence progresses. The helper resolves relative filenames from the config directory. The following commands illustrate the operator's local workflow. Values in uppercase are placeholders.

```sh
node nft/launch/robinhood.mjs catalogue CONFIG.json > unsigned.json
jq 'del(.data)' unsigned.json
# Verify Foundry's keystore wallet address matches .from before signing.
cast send --rpc-url "$TESTNET_RPC" --chain 46630 --account "$TESTNET_KEYSTORE" --create "$(jq -r .data unsigned.json)"
```

Copy the **mined** receipt's `contractAddress` into the config as `catalogue`. Verify chain ID, status and code. For calls to an existing address use:

```sh
node nft/launch/robinhood.mjs next-art CONFIG.json > unsigned.json
jq 'del(.data)' unsigned.json
# Only sign a result containing a .to and .data; a finished cabinet returns a digest instead.
cast send --rpc-url "$TESTNET_RPC" --chain 46630 --account "$TESTNET_KEYSTORE" \
  --value "$(jq -r .valueWei unsigned.json)" --data "$(jq -r .data unsigned.json)" "$(jq -r .to unsigned.json)"
```

Repeat `next-art` after each mined receipt. It recomputes the entire order-sensitive catalogue digest from the local manifest and resumes from registered page and design digests. When complete, independently review the full manifest, paired counts, code and cryptographic artwork hashes, then put the approved digest into `approvedCatalogueHash`. Use the following stages with the same preview/sign/receipt pattern:

| Command after `node nft/launch/robinhood.mjs` | Operator checkpoint |
| --- | --- |
| `seal CONFIG.json` | After cabinet approval, execute the irreversible seal on the testnet catalogue. |
| `desk CONFIG.json` | Deploy the Trench account implementation once. Confirm its runtime Keccak equals `DESK_CODEHASH` in the press source and record the address as `desk`. |
| `revisions CONFIG.json` | Set `revisionSteward` to the studio's release Safe. Deploy the append-only revision book and record it as `revisions`. The steward can only add revisions, never edit or remove them. |
| `press CONFIG.json` | Requires `desk` and `revisions`. Set `rightsFile` to the exact rights bytes (1–2,048), `approvedRightsSha256` to their 0x-prefixed SHA-256, `priceWei` as a decimal string, `treasury`, `closesAt` and `refundAt` as future UTC ISO datetimes. Review the refund window. Use the creation form of cast send and record the separate collection address as `press`. |
| `reserve CONFIG.json [RAW_PUBLIC_KEY.bin]` | Verify creation transaction input byte-for-byte against the prepared `press` data, confirm mined status, address, cabinet, settings, and pin the deployed code's Keccak in `approvedPressRuntimeHash`. Set `payer` to the actual buyer for this step. Omit the filename for ordinary purchase. Supply a file of exactly 1,952 public bytes to opt in. The reservation value is the same. |
| `reveal CONFIG.json ROUND.json` | Fetch the exact `targetRound()` from evmnet chain hash `04f1e9062b8a81f848fded9c12306733282b2727ecced50032187751166ec8c3` after `roundTime()` and before `refundAt()`. Save JSON with `round`, `signature`, `randomness`. The on-chain BLS verifier authenticates the round. |
| `assign CONFIG.json 16` | Any payer can advance the next seats. Repeat only while `assigned() < reserved()`. |
| `mint CONFIG.json 1` | Finalize the intended seat. Save the receipt and recover the PNG at its finalized block with the CLI above. Test a marketplace operator transfer, receiver acceptance and buyer key enrollment. |

The helper also accepts `nominate CONFIG.json SEAT.json` or `refund CONFIG.json SEAT.json` with `{"seat":1,"recipient":"0x…"}`. A nominee accepts with `accept CONFIG.json SEAT.json` and `{"seat":1}`. Adding `"keyFile":"raw-buyer.pub"` opts into a birth commitment. After delivery, the current owner can prepare `enroll CONFIG.json SEAT.json` with `{"seat":1,"keyFile":"raw-buyer.pub"}`. The `withdraw CONFIG.json` action pays the configured treasury. Save every mined receipt, including failed or retried attempts.

The actual block's gas paid, endpoints, addresses, sale decisions, production review and funded first sale come from the release operator. Verify OpenZeppelin 5.0.2, the canonical registry runtime and the drand BN254 precompiles on the chosen deployment chain. Mainnet deployment is outside this rehearsal helper. No immutable instance can be upgraded.

## Doors kept open

The collection is immutable, but two extension points are fixed at deploy time.

- **Revisions.** The sealed catalogue image is revision 0 and the Strata ground commits to it forever. The revision book (`TrenchesRevisions`) lets the steward append later SVG or PNG revisions. Each revision records the hash of the signed release that adopted it. By default a token shows its latest revision. Its holder can call `pinRevision(id, kind, n)` to show revision `n - 1`, for example `1` for the birth image, or `0` to follow the latest. Metadata carries a `Revision` attribute, and the recovery CLI verifies whichever revision is shown.
- **Agent mandates.** Each Trench's account (`TrenchDesk`) keeps the owner-only `executeCall`. The holder can also `grantMandate(agent, target, selector, expires)`, which lets one agent call one function on one contract until the expiry. Agents cannot send value, sign for the account, call the account itself or call the collection. A transfer ends every mandate the previous holder granted, and `revokeMandate` ends one early.

Both are exercised in `test/open-doors.mjs`. The preflight report above predates these changes and must be regenerated before a testnet deployment.
