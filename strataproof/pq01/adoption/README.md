# PQ-01 · Eight impressions with the ZKNox verifier

With its controller key already prepared, Strata’s new press used **2,252,966 gas** to open one signed batch and settle eight impressions on Robinhood Chain Testnet. The earlier press used **14,734,038 gas** for the same operation. That is **84.71% less gas**, or **281,620.75 gas per impression** compared with **1,841,754.75**. All eight claim transactions carried the same calldata as their counterparts in the earlier run. [New receipts](./benchmark/robinhood.json) · [Earlier receipts](https://strataproof.z3c4.chatgpt.site/proof/pq-01/recurring/robinhood-comparison.json)

## What was mined

| Operation | Earlier press | ZKNox press |
| --- | ---: | ---: |
| Prepare a fresh controller key once | 0 | 19,896,954 |
| Deploy the edition press once | 1,179,745 | 1,299,646 |
| Open one signed eight-impression batch | 14,213,890 | 1,732,642 |
| Settle eight claims in eight transactions | 520,148 | 520,324 |
| Opening and claims, with key ready | **14,734,038** | **2,252,966** |
| First use, including a fresh key and a new press | **15,913,783** | **23,449,566** |

The first batch costs more with a fresh key. If the controller signs two comparable eight-impression batches, the cumulative savings on openings cover the one-time setup. The key is registered with the shared adapter and can serve multiple batches or editions using that adapter on this chain. Each edition still enforces its own controller, signed domain and cap. The deployed verifier, permutation helper and adapter were reused from PQ-03. Their original deployment receipts are published separately. [Key registration](https://explorer.testnet.chain.robinhood.com/tx/0x1eb22d391b33167e3a4e29517d03bdadb1a620a0eb9bbf9d1f072bd318b0508a) · [Press deployment](https://explorer.testnet.chain.robinhood.com/tx/0x0e8882b8b5196c63267655b782e309f250408ea214875525d5c38872f029f77f) · [Opening](https://explorer.testnet.chain.robinhood.com/tx/0x5524f0bd02933ac4b36a2c04e6a94602c384a1b168739c5dc0d813cfba465f7a) · [Eighth claim](https://explorer.testnet.chain.robinhood.com/tx/0x0dbf202c57494d9abb348b8979d77e7130cc135064c749ac473d38959c7180e9) · [Shared deployments](https://strataproof.z3c4.chatgpt.site/proof/pq-03/prior-art-deployments.json)

## Eight, sixteen and sixty-four impressions

Each impression settles in its own claim transaction. A larger signed batch spreads its opening cost across more impressions and adds a longer Merkle proof to each claim. Both totals below exclude press deployment. The fresh-key column charges the full registration once across all openings.

| Impressions | Signed batches × claims | Prepared key, total gas | Fresh key, total gas | Evidence |
| ---: | ---: | ---: | ---: | --- |
| 8 | 1 × 8 | 2,252,966 | 22,149,920 | Mined |
| 16 | 2 × 8 | 4,505,884 | 24,402,838 | Projected |
| 16 | 1 × 16 | 2,792,122 | 22,689,076 | Projected |
| 64 | 8 × 8 | 18,023,464 | 37,920,418 | Projected |
| 64 | 2 × 32 | 7,778,864 | 27,675,818 | Projected |

The projections start with mined opening and claim costs. Fully signed local fixtures measured the extra gas for the different proof depths and claim positions. Signature bytes and calldata can change the exact gas on another run. The measured edition has a cap of 16. A 64-impression edition needs a cap of at least 64 and at least two signed roots because each root covers at most 32 claims. [Model and inputs](./projections.json) · [Local fixture measurements](./claim-depth.json)

## Rights and rejection checks

The mined run ended at block **162,373,976**, with impressions **#1–#8** issued to the test recipient and all eight claim positions consumed. A second studio implementation reconstructed the root and digest, verified the mined signature using OpenSSL, and checked the transaction receipts and final state. [Chain replay](./conformance/robinhood.json)

At the final mined block, a separate read-only simulation opened a correctly signed one-leaf batch for #17. Its valid membership proof reached the cap check and the press refused the claim. The supplemental signature was expired when published.

The original and rebuilt press agreed on all 20 local rejection checks, including the 14 previously published controls. They covered altered signatures, the wrong controller or recipient, proof membership, expiration, epoch revocation and replay. A cap-eight edition refused a correctly authorized ninth impression and left the refused position unspent. A cap-sixteen edition admitted #9 and refused #17. The controller key setup was reusable across both batches and press instances. [Conformance results](./conformance/local.json)

## Steward signing packet

**Prepared for the protocol steward’s ML-DSA-65 signature.** This is Strata’s first testnet press adoption candidate. The manifest binds the credited implementation, runtime hashes, license notices, conformance evidence and mined receipts. Formal adoption requires the designated steward’s signature over the exact statement and a separately authenticated checkpoint identifying their authority. The studio archivist can attest to the benchmark evidence. [Candidate manifest](./release/candidate.json) · [Exact statement](./release/statement.txt) · [Steward instructions](./release/README.md)

ZKNox authored the published ML-DSA-65 verifier. Strata adapted the raw-key format and integrated verification into the press. The sources retain the MIT notices for ZKNox, SHAKE/Fireblocks, SSTORE2 and InterfaceVerifier. PQ-03 remains open for other implementations. [Pinned ZKNox source](https://github.com/ZKNoxHQ/ETHDILITHIUM/tree/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046) · [Adapter and notices](https://github.com/introducingai/trenches/tree/9e28822206760707cf853073a5b21ca158f8e748/strataproof/pq03/zknox) · [PQ-03 key-reuse curve](https://strataproof.z3c4.chatgpt.site/proof/pq-03#key-reuse)

[Download the press, replay tools, signing packet and licenses](https://strataproof.z3c4.chatgpt.site/downloads/strata-pq01-adoption.tar.gz) · [Kit SHA-256](https://strataproof.z3c4.chatgpt.site/downloads/strata-pq01-adoption.sha256)
