# Fused motion reader

Two independent EVM readers ran the same motion packets on a fresh in-memory Shanghai chain. The reference first expands palette indices to a buffer and then materializes RGBA. The second writes RGBA directly. It emits a full EVM word for long repeats, copies eight previously rendered pixels at a time when the lookback is at least one word, and uses pixel-sized forward steps for shorter overlapping references. These are standard decoder techniques tested for this particular EVM profile.

| Same 36 RGBA frames, across three contracts | Media bytes | Complete runtime bytes | Deployment gas | Full read gas |
| --- | ---: | ---: | ---: | ---: |
| Byte-minimum entry with reference decoder | 2,356 | 9,232 | 2,149,392 | 7,052,343 |
| Byte-minimum entry with fused decoder | 2,356 | 7,156 | 1,701,076 | 1,040,925 |
| Token-count tradeoff with fused decoder | 2,382 | 7,182 | 1,706,828 | 1,039,249 |

The fused decoder takes 1,598 bytes in each clip's runtime. The reference decoder takes 2,290 bytes. The smaller reference encoding is optimal for this S1 packet metric, as established by the separate corpus lower-bound check. The 2,382-byte stream illustrates a different optimization goal: it consumes 1,676 fewer measured read gas units on the fused reader at the cost of 26 more stored bytes. Read measurements cover the entire clip in a cold local STATICCALL plus returndata copying by the same meter. End-user eth_call is a read. Deployment gas is from actual ephemeral local transactions. Gas tradeoffs in production vary with network, storage model, chunking, read frequency and other constraints.

## Reproduce

Install dependencies in the parent evm directory as documented in its README, then run:

```sh
node evm/fused/compare.cjs
node --test evm/fused/verify.test.cjs
node evm/replay.cjs evm/fused/fused-deployments.json
```

The first script rebuilds both readers, deploys all twelve benchmark combinations, checks frozen pixel digests, checks the last frame, rejects seven malformed inputs, and checks overlapping references at nine distances against independently generated expected pixels. It rewrites only the fused report and fused deployment archive. The second script independently verifies totals, corpus hashes, identical embedded payloads and the reproducible compiler-free replay. The final command plays the fused bytecode archive in its own ephemeral EVM. Generated local contract addresses and transaction hashes serve as reproducibility data only.
