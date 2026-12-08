# Reproduce PQ-03 execution gas

Each verifier executes under a 40,000,000-gas `STATICCALL` inside the same fixed gas meter. For a given case the caller, block, call gas limit, key, message, signature and ABI are identical. The meter copies the ABI input into memory before taking its first gas reading, then subtracts the second reading immediately after the call. This includes the cold call cost and the verifier’s own execution, including any calls it makes. Whole-transaction intrinsic gas, rollup data charges, deployment and printing fall outside this measurement.

At scoring, the service checks the frozen SHA-256 of each deployed runtime and the hash of the freeze block. A read-only Robinhood testnet `eth_call` at that block overrides code at a fixed meter address. The candidate and historical verifier execute at their actual addresses. The meter changes no deployed code or on-chain state. Each call must succeed and return exactly one canonical ABI boolean word. Reverts, gas exhaustion and malformed output fail the case. A provider or canonical block error interrupts the replay.

The fifteen NIST tests call `verifyRaw(bytes publicKey, bytes message, bytes context, bytes signature)`. The historical contract has a separate digest interface, `verify(bytes publicKey, bytes32 digest, bytes signature)`. That interface is used by both implementations on the six Captionist actions and fresh held-out digest inputs. Ranking uses the sum of the three valid held-out signatures. The six public Captionist signatures and the combined nine positive digest calls have separate reported totals. All 27 verdicts determine eligibility.

## Commands

From the extracted operator kit root with Node 22 or later, reproduce the recorded reference observation with one verifier call.

```sh
node pq03/benchmark/replay.mjs
```

After the freeze and draw, pass a deployed solver address from the public frozen roster. The runner fetches the published draw, loads the pinned corpus and measures both deployed verifiers at the freeze block. An optional `RH_TESTNET_RPC` selects another historical Robinhood testnet endpoint supporting state overrides.

```sh
node pq03/benchmark/replay.mjs 0xYOUR_FROZEN_VERIFIER_ADDRESS
```

The fixed meter is the EVM bytecode produced by compiling `StaticMeter.yul` as a Yul object with solc 0.8.28+commit.7893614a, Yul optimizer enabled with 200 runs and the Cancun EVM target. The object is the meter’s runtime. The score uses the embedded bytes in `meter.mjs`.
