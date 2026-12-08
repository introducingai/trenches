# PQ-03 three-control replay

The six public Captionist signatures are the shared workload for comparing the published studio reference, studio SHAKE-256 port and ZKNox prior art. The fifteen NIST ACVP cases qualify each control for correctness, including rejection cases. The official ranking uses the same accounting on three signatures made with fresh keys after the freeze. All three public controls are prize-ineligible.

## Results on the six public signatures

All three controls returned the expected result on all 21 public cases. At Robinhood parent block 162,368,005, ZKNox had the lowest adjusted cost. Replaying at the earlier block as described below reproduced every individual verdict, setup gas value and verification gas value.

| Control | Mean verification gas | Mean setup gas for the key used by each signature | Mean verification gas + setup / 16 |
| --- | ---: | ---: | ---: |
| Studio reference | 9,246,221.5 | 0 | 9,246,221.5 |
| Studio SHAKE-256 port | 8,690,733.5 | 0 | 8,690,733.5 |
| ZKNox ML-DSA-65 through the Strata adapter | 1,629,256 | 19,897,659 | 2,872,859.6875 |

The three distinct public keys cost 19,896,954, 19,898,580 and 19,897,932 gas to prepare. They occur three, two and one times respectively across the six public signatures. Mined deployment gas was 4,716,322 for the Keccak helper, 5,242,460 for the upstream verifier and 5,007,972 for the adapter. Those one-time deployments are accounted for separately from preparing each key.

## Reproduce the public comparison

Run from the repository root using Node 22 or later and an archive-capable Robinhood Chain Testnet RPC with `eth_simulateV1`. The default endpoint is the Robinhood public RPC. Set `RH_TESTNET_RPC` to use a different endpoint. Both modes use read-only RPC and require no wallet.

```sh
node pq03/prior-benchmark/replay.mjs > /tmp/pq03-comparison.json
diff -u pq03/prior-benchmark/robinhood-comparison.json /tmp/pq03-comparison.json
node pq03/prior-benchmark/replay.mjs --original-block > /tmp/pq03-original.json
diff -u pq03/prior-benchmark/original-block.json /tmp/pq03-original.json
```

The primary comparison pins the public network to the block that completed deployment of all three controls. It verifies the canonical block hash and checks each deployed runtime by SHA-256, including the ZKNox verifier, its Keccak-f[1600] helper and the Strata adapter. The only injected code is the common measurement wrapper for all three entries. The separate original-block comparison uses the original studio parent block 162,363,262. That snapshot predates deployment of the three ZKNox components, so it injects their exact subsequently deployed code at the same addresses with empty storage and initial contract nonce 1. Neither comparison broadcasts transactions.

## Read the measurements

For each case the replay starts from the same parent state. A stateless entry verifies directly and has zero setup. A prepared entry expands the supplied 1,952-byte FIPS 204 public key on chain, pays for two SSTORE2 writes and records the pointer pair under SHA-256 of the raw key. Its setup transaction (`S`) and verification transaction (`V`) are separate transactions in a simulated block. The adapter forwards the message and context, or the signed 32-byte Captionist digest, to the unchanged ZKNox verifier. Calls begin with cold access lists. Each transaction includes intrinsic and calldata gas. Verification includes the common measurement wrapper. One-time component deployment gas is available separately in the deployment manifest.

Each Captionist row counts once. The exact comparison is `(16 × sum(V) + sum(S)) / (16 × 6)`. Six signatures share three historical keys. The summary therefore lists setup gas per distinct key and the setup mean weighted by each signature's key. Each row represents the cost of that key spread across a hypothetical sixteen verifications. The official fresh-key comparison uses one valid signature per key. Public results do not predict that ranking.

The comparator uses the published [ZKNox ETHDILITHIUM ML-DSA-65 verifier at commit 4c370bb](https://github.com/ZKNoxHQ/ETHDILITHIUM/tree/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046). The vendored source, compiler settings and key-format adapter are in [pq03/zknox](../zknox/). The [ZKNox deployment manifest](../prior-deploy/deployments.json), [studio deployment manifest](../studio/deployments.json), [public corpus](../corpus/vectors.json) and [meter source](../benchmark/meter.mjs) are the replay inputs.
