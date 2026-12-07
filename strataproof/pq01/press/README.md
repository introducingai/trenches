# PQ-01 finite press

The testnet operation uses one zero-value transaction to create a finite research edition, verify a single ML-DSA-65 authorization, and record impression numbers 1 and 2. Each number consumes one right out of a cap of two. The edition creates research records and conveys no rights over a Trenches artwork. Its two-leaf workload extends the earlier 49-action gas comparison with a settlement policy.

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

`local-rehearsal.json` records the two impressions in a private block and 14 rejected policy cases. Its hash identifies only that local replay. An RPC gas estimate is also a preflight. To establish a public result, use the transaction hash returned by the submitting wallet and run the command below. Set `RH_TESTNET_RPC` to choose a read-only Robinhood testnet RPC.

```sh
node inspect.mjs 0xTRANSACTION_HASH
```

The checker reconstructs the exact signed intent from public transaction input, verifies the ML-DSA-65 signature independently in JavaScript, confirms that the successful contract creation appears in its canonical block, checks the exact deployed bytecode, verifies one batch event and two impression events, then reads the recorded cap, two recipients, controller and consumed bitmap. Its output reports inclusion and the receipt's gas used. Later checks can detect a reorganization. For a specific studio run, also compare its sender to the authorized studio wallet.
