# PQ-01 finite press

The studio issued a two-impression research edition under one ML-DSA-65 authorization. Each numbered impression consumes one press right.

## Robinhood testnet receipt

One transaction created the press and issued both impressions to the studio wallet on December 7, 2026 at 23:44:25 UTC.

| Receipt field | Recorded value |
| --- | --- |
| Status | Success (`0x1`) |
| Block on chain 46630 | [162,338,748](https://explorer.testnet.chain.robinhood.com/block/162338748) |
| Impressions issued | **#1 and #2** of 2 |
| Gas used | **15,490,618** |
| Published gas estimate | 15,621,217 |
| Difference | 130,599 gas below estimate (0.84%) |

The receipt contains one batch opening and two impression events. The published estimate used the same two-impression workload with a separately generated research key and signing window.

[Transaction on the explorer](https://explorer.testnet.chain.robinhood.com/tx/0x8733a3aad8ceb6a3793888de290e65d0dbc4f12fc9b4e89d59384fb317ecbaed) · [Machine-readable receipt](/proof/pq-01/press/robinhood-receipt.json) · [ML-DSA-65 receipt seal](/api/proof/receipts/seal/proof/pq-01/press/robinhood-receipt.json) · [Original estimate](/proof/pq-01/press/public-estimate.json)

## Edition cap after settlement

At the end of block 162,338,748, the new press reported `issued = cap = 2`. Both signed positions were spent and impression #3 had no recipient. Read-only calls at that block returned `claimed` for a spent position and `position` for a third position outside the signed batch. A local test of the same bytecode isolated the cap rule. It supplied a fresh valid batch signature and an unused position for #3. The call reverted with `impression` and the count stayed at two.

The original Captionist #0852 edition has eight rights. At the same block, a read-only replay of its validly signed ninth impression returned `InsufficientCapacity()`. The cap and refusal checks on Robinhood used read-only calls.

[Public two-impression cap check](/proof/pq-01/press/batch-cap.json) · [Local cap-rule test](/proof/pq-01/press/local-cap-control.json) · [Original signed ninth-impression check](/proof/pq-01/press/historical-cap.json)

## Kyun machine attestations

Kyun, the studio’s second machine, signed all **42 of 42** jobs under its new ML-DSA-65 key. The worker checked and submitted one job at a time. The live ledger adds a job’s attestation link after the hosted verifier accepts and stores its signature.

| Event on December 7, 2026 | Received at (UTC) |
| --- | --- |
| Key rotation recorded | 23:43:54.292 |
| 12th attestation | 23:45:33.433 |
| 13th attestation | 23:45:41.131 |
| 42nd and final attestation | 23:49:19.460 |

Three jobs replayed the PQ-01 authorization match, the B-01 schedule and the A-01 image packets. The other 39 checked archived files against their pinned hashes. Each of the 42 signatures passed verification.

[All 42 attestations and timestamps](/proof/pq-01/press/kyun-run.json) · [Live Kyun ledger](/api/proof/pq01/kyun/ml-dsa-65)

## What the controller signs

The opening message is a 32-byte Keccak-256 digest of Solidity ABI-encoded fields. It binds the open type, release version, chain ID, press contract address, edition identifier, controller public-key digest, edition cap, epoch, batch nonce, opening and expiration timestamps, action count and ordered Merkle root. Each leaf binds the issue type, leaf position, impression number and recipient. The protocol gives internal nodes a separate type and fixes the left/right order at every level. For non-power-of-two trees, the producer pads unused positions to the next power of two. Padded positions are outside the signed count and cannot be exercised. The application supplies one 32-byte digest to the deployed verifier's pure ML-DSA-65 interface.

The included transaction profile initializes a new synthetic edition with cap two, epoch one and batch nonce one. Both impressions go to the gas payer, under a controller research key generated for this run. The gas payer selects the EVM transaction nonce before signing the certificate so the certificate commits to the resulting CREATE address. A nonce change requires rebuilding the transaction. The chain accepts addresses and fees using its existing wallet transaction scheme. An artist edition would need its own authoritative controller enrollment.

## Expiry, revocation, and settlement

| Decision | Contract rule |
| --- | --- |
| Validity window | Opening a batch and exercising each leaf require `validAfter <= block.timestamp < expiresAt`. The maximum interval is seven days. The wallet prepares a one-hour remaining window from the latest block time. |
| Revocation | A second typed ML-DSA-65 message binds the same contract and key, an exact old epoch, and a deadline. Any relayer may submit it. Inclusion increments the active epoch, invalidating every unconsumed authorization in the old epoch, including signed batches that have never been opened. |
| Ordering | The ledger follows inclusion order. Revocation takes effect when mined. An impression that settled earlier remains assigned. Submitting two competing transactions to a mempool cannot establish their order. |
| Replay | A nonce is single-use per epoch. Each root has a consumed-position bitmap, each edition preserves a mapping of issued numbers, and each number must lie between one and the edition cap. |
| Atomicity | The constructor opens one root and consumes both signed leaves in the same call. If either fails, the entire creation reverts. |
| Verification authority | The contract checks the controller key hash, the 1,952-byte public key, the 3,309-byte signature, and the pinned historical verifier runtime before it accepts a new root or revocation. A successful leaf claim uses the cached root. |

This version revokes all outstanding batches in an epoch together. A controller who needs unconsumed actions from the retired epoch must reauthorize them. The public two-print trial consumes its full cap immediately. A separate local six-print fixture tests expiry, revocation and reauthorization with genuine signatures and unconsumed rights.

## Evidence and replay

The historic verifier on chain 46630 is `0xB758993b30a4Ac00dDd45592551a6d35C33388d6`. Its deployed bytecode has Keccak-256 `0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f`. The port to the finite press uses an EVM-native authorization digest. An earlier round's signed JSON root cannot authorize this edition. [Verifier on Robinhood testnet](https://explorer.testnet.chain.robinhood.com/address/0xB758993b30a4Ac00dDd45592551a6d35C33388d6)

From the `pq01/press` directory, use Node 22 or later. The replay starts a loopback Anvil and installs the public verifier's exact pinned runtime. The recorded rehearsal used Anvil 1.7.1. Set `ANVIL_BIN` to its location or put `anvil` on PATH. Set `VERIFIER_HEX` to a hex file with the deployed runtime to run offline.

```sh
npm ci --ignore-scripts
node compile.cjs
node rehearse.mjs replay.json
```

`local-rehearsal.json` records the two impressions in a private block and 14 rejected policy cases. Its hash identifies only that local replay. An RPC gas estimate is also a preflight. To reproduce the public receipt checks, run the command below. Set `RH_TESTNET_RPC` to choose a read-only Robinhood testnet RPC.

```sh
node inspect.mjs 0x8733a3aad8ceb6a3793888de290e65d0dbc4f12fc9b4e89d59384fb317ecbaed
node check-batch-cap.mjs 0x8733a3aad8ceb6a3793888de290e65d0dbc4f12fc9b4e89d59384fb317ecbaed
```

The checker reconstructs the exact signed intent from public transaction input, verifies the ML-DSA-65 signature independently in JavaScript, confirms that the successful contract creation appears in its canonical block, checks the exact deployed bytecode, verifies one batch event and two impression events, then reads the recorded cap, two recipients, controller and consumed bitmap. Its output reports inclusion and the receipt's gas used. Later checks can detect a reorganization. For a specific studio run, also compare its sender to the authorized studio wallet.
