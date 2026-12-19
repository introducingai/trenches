# Replay PQ-03 verification and per-key setup gas

Every ranked observation uses `eth_simulateV1` against the same canonical Robinhood testnet parent block, with validation disabled and a fixed sender. One simulated block contains separate EVM transactions. Each transaction starts with fresh account and storage access lists. Storage and newly created key contracts from setup remain available to verification in that sequence. Nothing is written on chain.

**Verification gas (V)** is the simulated transaction’s `gasUsed`, including intrinsic gas, encoded calldata, a common metering wrapper and its call into the deployed verifier. The wrapper enforces a read-only `STATICCALL` and a canonical boolean. Its inner-call reading is also published for diagnosis. The score does not use `eth_estimateGas`, mined receipt values or a fee in ETH. Initial verifier deployment is reported outside this metric.

**Setup gas (S)** is zero for stateless entrants, which must process the supplied raw key inside each verification. Prepared entrants execute a separately metered `prepareKey(bytes rawPublicKey)` transaction, including any storage writes or per-key contract creation. The return value must be the SHA-256 of the original raw public key, as a single bytes32. A second cold transaction calls `verifyPrepared(bytes32 keySha256,bytes32 digest,bytes signature)` using that handle. Each fresh positive case must refuse the unregistered key before setup, accept after setup, and refuse an unrelated handle afterward. The two eligibility probes are excluded from both S and V. A new simulation begins for each case.

Each eligible solver reproduces all 15 NIST and six Captionist verdicts plus three valid and three altered held-out cases. Three fresh keypairs are derived from a separate, post-freeze random draw. Each held-out positive uses a different key. Ranking uses the mean of **V + S/16** over those three pairs. The exact score is `(16 × sum(V) + sum(S)) / 48`, in gas per verification. Equal numerators share rank. Sixteen uses per key is the amortization assumption. The measured sample contains one valid verification under each of three fresh keys. Each receipt lists verification, per-key setup, the inner call and the raw-key SHA-256 for each valid ranked case. Captionist and combined subtotals are separate diagnostics.

Prepared NIST cases run the same setup followed by the raw-format call with the original public key, message, context and signature. NIST setup and verification are correctness diagnostics. The score uses the three post-freeze positive cases only.

All three fixed comparators must pass before the prize bar resolves. Beat their lowest numerator strictly. A derivative must also beat each declared upstream release under identical conditions. Link the author, source, commit, license, changes and corresponding comparator. Unresolved upstreams withhold qualification. A matching source and build review is required before any award. Funding is pending.

## Reproduction

From the extracted kit root, this command reproduces the **historical v1** single-signature calibration of the old digest verifier, using the original inner-call method.

```sh
node pq03/benchmark/replay.mjs
```

For a v3 frozen solver, use the command below after the draw. This downloads the published roster and draw, regenerates the keys, checks pinned bytecode and block hashes, and reproduces the simulated receipts for the solver, all three fixed comparators and any listed upstream comparator addresses. Set `RH_TESTNET_RPC` to an archive endpoint supporting `eth_simulateV1` and state overrides if desired.

```sh
node pq03/benchmark/replay.mjs 0xYOUR_FROZEN_VERIFIER_ADDRESS
```

`StaticMeter.yul` produces the shared wrapper. The released runtime was compiled with solc 0.8.28+commit.7893614a, Yul optimization enabled with 200 runs and Cancun as the EVM target.
