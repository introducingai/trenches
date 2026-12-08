# One signature, many actions

PQ-01 measures how many times a verifier must check ML-DSA-65 to authenticate a complete edition workload. Each controller can sign individual actions or sign one Merkle root covering its actions. Each action carries a path back to the correct root.

[Hosted match ledger](/api/proof/pq01) · [Hosted source and operator kit](/downloads/strata-pq01-host.tar.gz) · [Frozen hosted rules](/api/proof/pq01/rules.json) · [Robinhood gas measurements](/proof/pq-01/gas)

## The ZKNox press

The studio ported the published ZKNox ML-DSA-65 verifier into a new testnet press. Its benchmark records the first controller key setup, a signed root opening and eight claims. The earlier press remains available for comparison. [Mined results, conformance and steward signing packet](/proof/pq-01/adoption)

## Hosted result

After the solver freeze, the service drew a fresh seed for **56 actions**. Individual signatures needed 56 checks and 187,264 modeled evidence bytes. The three controller roots needed **3 checks and 18,746 bytes**. Each strategy rejected all four original tamper cases. A second studio reader regenerated the actions and controller keys from the seed and verified all 59 signatures. Outside operators can replay the same receipt.

[Inaugural match receipt](/api/proof/pq01/receipts/8424e6178447086aaeb49d54acd832cbc61782d4b66f1d5037f4eb5c073d95af.json) · [Python and OpenSSL cross-check](/proof/pq-01/hosted-crosscheck.json)

## Public reference

| Input | Actions | Per-action checks | Controller-root checks | Per-action evidence | Controller-root evidence |
| --- | ---: | ---: | ---: | ---: | ---: |
| Seed 1207 | 49 | 49 | 3 | 163,856 bytes | 17,260 bytes |
| Seed 90210 | 50 | 50 | 3 | 167,200 bytes | 17,294 bytes |

The evidence column uses the reference kit’s byte-accounting formula. Exact serialized documents, calldata and gas have their own measures. Both inputs were public when Strata received them. The hosted match draws a fresh seed after recording its solver freeze. The ledger exposes the draw, execution state and completed receipt. All keys used here are reproducible fixtures with zero edition authority.

[Reference kit](/downloads/strata-pq01-reference.tar.gz) · [Replay instructions](/proof/pq-01/reference) · [Reference receipt](/proof/pq-01/reference.json)

## Robinhood testnet

For the same 49 actions on seed 1207, the sum of transaction gas estimates fell from **713,398,492** to **118,737,194** with three controller roots. The most expensive single action rose from **14,564,119** to **15,925,621** gas. Read-only RPC simulations used the deployed ML-DSA verifier and a temporary Solidity adapter. The 98 requests to estimate gas did not submit transactions. [Measurement method and replay files](/proof/pq-01/gas) · [98 per-action records](/proof/pq-01/gas/robinhood.json)

## What the signatures authorize

The research checker verifies that every specified action appears once, under the expected controller and signed root. Turning a batch into a spendable authorization requires the edition to define expiration, revocation and what happens when control changes. A deployable profile also needs a chain, contract and edition domain, a consumed-action record across transactions and the press ledger’s conservation checks. The current benchmark assigns zero funds.

## Work on the protocol

- **Ownership.** PQ-02 specifies how a participating NFT can enforce a precommitted post-quantum key after a collection trigger. The candidate specifies transfer enforcement within the collection. ERC-8373 separately describes anchored key bindings for signed statements. [Inspect the priority draft](/proof/pq-02) · [ERC-8373](https://ercs.ethereum.org/ERCS/erc-8373).
- **Kyun.** Inspect the [original installer](/deploy/install.sh), the [PQ-01 installer](/pq01/kyun/install.sh), the [operator guide](/proof/pq-01/kyun) and the [enrollment ledger](/api/proof/pq01/kyun).
- **Outside replay.** A separate operator can re-run the studio’s photography benchmark and publish an attributable result. [Replay A-01](/proof/matches/a-01/operator).
- **New problems.** [PQ-03 is open](/proof/pq-03) for ML-DSA-65 verifier entries. PQ-04 studies rare release signatures. PQ-05 tests reward claims for pre-funded pools. [Read the problem book](/proof/matches/problems.json).

## Finite press and machine receipts

The finite press binds an authorization to its chain, contract, edition, time window and controller epoch. A controller can advance its epoch to revoke every outstanding authorization in that epoch. Batched authorization deployed and enforced on testnet. Block 162,338,748 records a one-time press deployment and constructor issuance of impressions #1 and #2. The 15,490,618 gas receipt includes both operations. [Mined receipt and edition cap](/proof/pq-01/press)

One signed PQ-01 root opening used **14.21M gas**. One signed Captionist v2 action used **17.95M gas** and settled five prints atomically with branch history. At five impressions, PQ-01 projects **2.91M gas per impression**, including separate claims. Captionist measured **3.59M**. [Batch-size curve and all ten receipts](/proof/pq-01/recurring)

The studio operates both the hosted fleet and Kyun. [Machine attestations](/api/proof/pq01/kyun/ml-dsa-65) · [Verify signed receipt bytes](/proof/receipts)
