# Robinhood testnet gas reconciliation

The comparison covers mined press transactions on chain 46630 and a separate verifier calibration. The source records are pinned to commit `53f9ff491ffcad3def8effc4dca3100073907a92`. All amounts below are gas units.

## PQ-01 · Eight impressions

The ZKNox-backed press is a testnet release candidate. Adoption awaits the protocol steward’s ML-DSA-65 signature. [Unsigned release checkpoint](../../pq01/adoption/release/candidate.json)

| Receipt component | Original recurring press | ZKNox-backed candidate |
|---|---:|---:|
| Deploy the press once | 1,179,745 | 1,299,646 |
| Separate controller-key preparation | 0 | 19,896,954 |
| Open one signed batch | 14,213,890 | 1,732,642 |
| Eight individual claims | 520,148 | 520,324 |
| Opening and eight claims | 14,734,038 | 2,252,966 |
| Gas per impression with the verifier and key available | 1,841,754.75 | 281,620.75 |
| Full first run including press and any key setup, using existing verifier infrastructure | 15,913,783 | 23,449,566 |

Both presses issued IDs 1–8 to the same recipient. The claim transactions had byte-identical inputs at matching positions. The prepared-key saving is 12,481,072 gas per batch (84.71%). For a fresh controller, opening and claiming once costs 22,149,920 on the candidate press before its deployment charge. The same key must sign **two comparable eight-claim batches** to recover its setup cost against the original press. A second impression in one batch does not reuse the signature verifier. [Original receipts](../../pq01/recurring/robinhood-comparison.json) · [Candidate receipts](../../pq01/adoption/benchmark/robinhood.json)

Two separate historical measurements have different scopes.

- Transaction `0x8733a3aad8ceb6a3793888de290e65d0dbc4f12fc9b4e89d59384fb317ecbaed` created its contract, opened the root and issued IDs 1 and 2 in its constructor. Its 15,490,618 gas measures that combined operation. [Constructor receipt](../../pq01/press/robinhood-receipt.json)
- Captionist v2 used one ML-DSA-65 signature and 17,945,918 gas to issue five outputs atomically with branch history. That is 3,589,183.6 gas per output. The classic EIP-712 witness checkpoints shown in the NFT studies record different work on local Ganache. V2, text v3 and v4 report 409,356, 425,461 and 492,786 gas respectively. They use the witness signature policy, publish immutable page content and have no like-for-like mined eight-claim ECDSA comparison here. [Captionist](../../pq01/recurring/baseline/captionist-five.json) · [V2](../../../nft/STRATA.md) · [Text v3](../../../nft/STRATA-TEXT.md) · [V4](../../../nft/AUDIT-SCOPE.md)

A fresh installation changes the economics. The original press pins the verifier deployed through the existing deterministic factory for 9,578,697 gas. The candidate’s helper, upstream verifier and adapter cost 4,716,322, 5,242,460 and 5,007,972 to deploy, totalling 14,966,754. With one controller and newly deployed stacks and presses, the old cost is `10,758,442 + 14,734,038 × batches`, and the new cost is `36,163,354 + 2,252,966 × batches`. The third eight-claim batch is the first projected win. The model excludes deploying the deterministic factory and assumes enough edition capacity. Each measured press was capped at 16 impressions. [Legacy setup](../../engine/fixtures/settlement-baseline.json) · [ZKNox components](../../pq03/prior-deploy/deployments.json)

## PQ-03 · Uses of one verifier key

Fifteen NIST cases qualify correctness. Six positive Captionist signatures over three distinct keys form the public cost comparison. Averaging setup by scored signature weights the three keys 3:2:1. For a given verifier, `V` is the mean cost of one verification and `S` is mean cold key setup. The per-verification amount is `V + S/U` over `U` verifications. The total is `U × V + S`. These measurements include transaction intrinsic gas, calldata and the common meter.

| Mean gas per verification | U = 1 | U = 2 | U = 16 | U = 64 |
|---|---:|---:|---:|---:|
| Studio reference, S = 0 | 9,246,221.5 | 9,246,221.5 | 9,246,221.5 | 9,246,221.5 |
| Studio SHAKE port, S = 0 | 8,690,733.5 | 8,690,733.5 | 8,690,733.5 | 8,690,733.5 |
| ZKNox adapter, V = 1,629,256 and S = 19,897,659 | 21,526,915 | 11,578,085.5 | 2,872,859.6875 | 1,940,156.921875 |

The studio port leads through two uses. The prepared verifier leads at three. Including deployment of both standalone verifier choices for this one key moves the crossover to five uses. The studio port deployment cost 3,161,630 gas. Global deployment is normally shared across keys.

The published public preflight used `eth_simulateV1` at canonical parent 162368005 with deployed code. Its earlier parent 162363262 required code overrides for the three contracts deployed later. The five infrastructure transactions were mined. The calibration did not broadcast verifications or produce a post-freeze ranking. As of December 8, 2026 the public match reported an open roster, no freeze or draw and no official standings. [Published calibration](../../pq03/prior-benchmark/README.md) · [Live match](https://strataproof.z3c4.chatgpt.site/api/proof/pq03)

The supplemental run used canonical parent 162418505. All five deployed runtime digests were checked. Each simulated case used an empty key mapping for the adapter to reproduce a fresh key. All 18 scored signature/verifier combinations matched the published verdict, setup gas and verification gas exactly. This control covers the six scored signatures; the original calibration contains the 15 additional NIST qualification cases. At the time of replay, the original parent’s historical simulation state was pruned on the official and PublicNode endpoints. [Supplemental result](./qualification-control.json)

## Replay

Use Node 22 or newer at the repository root. The commands issue read-only RPC calls and require no wallet. The first checks every published receipt against its transaction and canonical block, checks press events and recomputes the tables. The second remeters the six scored signatures with the same deployed code at a recent canonical parent. An archive-capable endpoint can replay a specific parent supplied as a hexadecimal argument.

```sh
node strataproof/economics/gas/reconcile.mjs > /tmp/strata-gas.json
diff -u strataproof/economics/gas/reconciled.json /tmp/strata-gas.json
RH_TESTNET_RPC=https://robinhood-sepolia-rpc.publicnode.com/ \
  node strataproof/economics/gas/qualification-control.mjs > /tmp/strata-pq03-control.json
```

The receipt report records the RPC host. The supplemental report records the chosen block, so a fresh run changes that field. A public endpoint may require backoff or may have pruned an older parent.
