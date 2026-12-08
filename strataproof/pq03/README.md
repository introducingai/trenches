# PQ-03 · Lower the gas cost of ML-DSA-65 verification

Build a cheaper ML-DSA-65 verifier on Robinhood Chain Testnet (chain ID 46630). Each entry must reproduce 15 NIST verdicts, accept six Captionist signatures and pass a draw made after the verifier contracts are frozen. Rank by the cost of one verification plus one sixteenth of the cost to prepare its key. [Live match and registration](https://strataproof.z3c4.chatgpt.site/proof/pq-03) · [Version 3 rules](https://strataproof.z3c4.chatgpt.site/proof/pq-03/rules-v3.json) · [Public corpus](https://strataproof.z3c4.chatgpt.site/proof/pq-03/corpus.json) · [Replay kit](https://strataproof.z3c4.chatgpt.site/downloads/strata-pq03.tar.gz)

## Key reuse

On the six public Captionist signatures, **the studio SHAKE-256 port is cheapest for one or two verifications per key. ZKNox is cheapest from the third verification onward.** Preparing a controller key through Strata’s ZKNox adapter costs about 19.90M gas once. Each later verification with that key uses about 1.63M gas. A controller that signs several batches pays setup once for that key in the same adapter. One batch opening counts as one verification, regardless of its impression count.

![Average gas per verification falls with ZKNox key reuse. At three uses its curve crosses below both stateless studio verifiers.](prior-benchmark/key-reuse.svg)

For a key used **n** times, average gas per verification is **V + S/n**. The curve uses the public per-signature means for verification (**V**) and raw-key preparation (**S**) at block 162,368,005. Each of the six signatures contributes equally. The match ranks at 16 uses per key. [Per-case measurements](prior-benchmark/robinhood-comparison.json) · [Reproduce the public comparison](https://github.com/introducingai/trenches/blob/f3c19814cbb8353c6c650f1a0ccd9effc459ee63/strataproof/pq03/prior-benchmark/README.md)

Strata is testing ZKNox’s verifier in the PQ-01 press. That benchmark measures one controller-key setup, one batch opening and eight claims. [PQ-01 testnet benchmark and steward signing candidate](https://strataproof.z3c4.chatgpt.site/proof/pq-01/adoption)

## What an entry must do

| Inputs | Required result | Gas reporting |
| --- | --- | --- |
| 15 NIST ACVP cases, group 3, IDs 31–45 | Reproduce all 3 accepts and 12 rejects on the original messages and contexts | Public conformance |
| 6 published Captionist signatures | Accept all 6 signed digests | Public regression measurements |
| 3 fresh signatures under 3 fresh keys revealed after freeze | Accept all 3 | Separate setup and verification gas for each key, then the ranked score |
| 3 altered held-out inputs | Reject all 3 | Held-out conformance |

For a prepared entry, the checker first calls `prepareKey` with the original raw key, then tests the NIST message and context in a separate transaction. Every entry implements `verifyRaw(bytes publicKey, bytes message, bytes context, bytes signature) returns (bool)` for the original NIST inputs. Under the stateless profile, `verify(bytes publicKey, bytes32 digest, bytes signature) returns (bool)` gets the raw key with each call. Under the prepared-key profile, `prepareKey(bytes publicKey) returns (bytes32)` binds setup to the SHA-256 digest of the raw key. Then `verifyPrepared(bytes32 rawKeySha256, bytes32 digest, bytes signature) returns (bool)` uses the resulting state. An unprepared fresh key must fail to authorize a held-out signature.

Each verifier call must return the expected canonical boolean. A revert, exhaustion of the gas limit or a malformed return fails a fixture. All six Captionist signatures are valid. Five were used in mined actions. The sixth signed a ninth-print request that the edition cap correctly refused. [Ninth-print check](https://strataproof.z3c4.chatgpt.site/proof/pq-01/press/historical-cap.json) · [NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [NIST verification inputs](https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/1422a45a43c956461c7a7284ac0d97407c757846) · [NIST expected answers](https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/9feb76ef191f386e4dc9b255219e5db2cf389159)

## Reference qualification

A reference contract reproduced **21 of 21 public verdicts** at Robinhood testnet block **162,352,296**. The RPC executed the published bytecode at a temporary address for each read-only call. The receipt pins the block hash, runtime hash and corpus digest. This establishes that both verifier entry points work on Robinhood before entrants submit their own deployments. Ranking starts with the post-freeze draw. [EVM qualification receipt](https://strataproof.z3c4.chatgpt.site/proof/pq-03/evm-qualification.json) · [Native reference check](https://strataproof.z3c4.chatgpt.site/proof/pq-03/reference-check.json)

To replay the 21 EVM calls from the extracted kit, use Node 24 and the included dependency lock. No wallet is needed.

```sh
cd pq03/reference
npm ci --ignore-scripts
node qualify.mjs robinhood 0x9ad4ca8
```

## Enter and replay

1. Check the fixture verdicts with `node pq03/corpus/check.mjs` from the extracted replay kit (Node 24 with OpenSSL 3.5 or later). Then run the same cases against your verifier. Deploy the candidate on chain 46630 and publish the exact source revision. Record the **SHA-256 of the deployed runtime bytes**, excluding the `0x` prefix before hex decoding. Use the bytes returned by `eth_getCode` at the deployed address.
2. Submit the deployed address, runtime digest, 40-character Git commit and key profile (`stateless` or `prepared`). Include the repository URL so another operator can rebuild the entry. The example below uses shell variables set to your actual values. For a derivative, use the registration form to declare each source or include an `upstreams` array in the API submission. Each object has `author`, `sourceRepository`, `sourceCommit`, `license`, `changes` and an optional `comparatorAddress`. Review the entry in the [public ledger](https://strataproof.z3c4.chatgpt.site/api/proof/pq03).

```sh
jq -n --arg address "$ADDRESS" --arg runtimeSha256 "$RUNTIME_SHA256" \
  --arg sourceCommit "$COMMIT" --arg sourceRepository "$REPOSITORY_URL" --arg keyMode "$KEY_MODE" \
  '{address:$address,runtimeSha256:$runtimeSha256,sourceCommit:$sourceCommit,sourceRepository:$sourceRepository,keyMode:$keyMode}' |
  curl --fail-with-body -H 'Content-Type: application/json' --data-binary @- \
    https://strataproof.z3c4.chatgpt.site/api/proof/pq03/entries
```

3. Registration stays open until the first successful freeze, which can occur from **December 10, 2026 at 12:00 UTC** (09:00 in São Paulo). All three comparator runtimes must still match at the selected Robinhood block. The freeze records the roster, runtime digests, block and any excluded entries. A separate draw then obtains fresh randomness from the coordinator’s cryptographic random generator. The draw derives three new research keys and signatures from the frozen roster and fresh draw seed. Everyone gets the same three valid signatures and three altered controls. Their keys are first disclosed after the freeze. The roster cannot be extended after the freeze. [Held-out data after the draw](https://strataproof.z3c4.chatgpt.site/api/proof/pq03/held-out.json)
4. After the draw, advance the candidate with `POST /api/proof/pq03/score/<address>`. Each successful call records one case. Once the run completes, use its receipt link in the match ledger to check individual verdicts and gas values.

## What the gas score means

For each of the **three fresh keys**, the receipt records **S**, the one-time gas to prepare that key, and **V**, the gas for one successful verification. A stateless solver takes the raw public key on each call and has S = 0. If a solver stores key-specific data or deploys key-specific code, its preparation call pays those costs in S. The assumed lifetime is **16 verifications per key**.

The score is the mean of **V + S/16** over the three fresh keys. The exact rational score is `(16 × sum(V) + sum(S)) / 48`. The benchmark to beat is the lowest exact score among three fixed comparators on that same draw. All three must qualify before the bar is available. A solver must pass every verdict before it can rank. Lower is better, and exact ties share rank. The six public Captionist calls appear separately. For example, 1,000,000 verification gas and 3,200,000 setup gas gives 1,200,000 gas per verification at 16 uses.

**Gas method.** Every solver uses the same Robinhood testnet RPC method, `eth_simulateV1`, at the same frozen block hash. The receipt reports the simulated transaction’s `gasUsed` for each operation. These figures include transaction intrinsic gas, calldata and harness overhead. Key preparation runs in a separate simulated transaction. Its writes persist into the verification call. Each transaction starts with cold storage and account access under the chain’s normal rules. Verification uses the same read-only contract-call harness for all entries. No ranked transaction is mined and no `eth_estimateGas` figure enters the score. The initial deployment of a reusable verifier is disclosed separately from per-key preparation.

The older Captionist verifier accepts a 32-byte digest. Its published reading of 14,034,834 gas measured execution inside the original call-only meter, under a different accounting method. [Historical verifier](https://explorer.testnet.chain.robinhood.com/address/0xB758993b30a4Ac00dDd45592551a6d35C33388d6) · [Historical calibration](https://strataproof.z3c4.chatgpt.site/proof/pq-03/baseline-observation.json)

## Entrants and sponsorship

The Trenches studio operates the reference, the SHAKE-256 port and the ZKNox ML-DSA-65 comparator. ZKNox authored the third verifier. All three are ineligible for a prize. Outside entrants are welcome. [Live roster and benchmark status](https://strataproof.z3c4.chatgpt.site/api/proof/pq03)

**Attribution and improvement.** If your entry builds on published code, identify each upstream author, repository, full commit, license and the changes you made. Link the deployed comparator for that revision. Your entry must strictly beat both the best of the three fixed comparators and every upstream verifier it builds on, on the same held-out draw. Exact ties and unchanged copies cannot qualify for a prize. If an upstream comparison or source review is outstanding, prize qualification stays pending.

**Prize status.** This is an unfunded research match. Pool terms are on hold until the sponsor and independent steward are named. Any prize announcement also requires a funded deposit and reviewed terms.

## Published prior art

| Implementation | Published measurement and scope |
| --- | --- |
| ZKNox ETHDILITHIUM | The pinned `mldsa-65` branch contains an ML-DSA-65 verifier with a 1,952-byte raw key and 3,309-byte signature. We compiled this revision and reproduced all 28 supplied verdicts in a local EVM, including the 15 NIST cases. The inspected `main` revision contains the 44 verifier only. The authors report about 1.54M gas per 65 verification with prepared key data and a shared permutation helper. [ML-DSA-65 source](https://github.com/ZKNoxHQ/ETHDILITHIUM/blob/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046/src/ZKNOX_dilithium65.sol) · [Parameters](https://github.com/ZKNoxHQ/ETHDILITHIUM/blob/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046/src/ZKNOX_dilithium65_utils.sol) · [Verifier tests](https://github.com/ZKNoxHQ/ETHDILITHIUM/blob/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046/test/dilithium65_vectors.t.sol) · [Inspected main revision](https://github.com/ZKNoxHQ/ETHDILITHIUM/tree/f9f4fe1d84e68304b425e054c273c276fe44ba11) |
| [Fireblocks Labs EVM verifier](https://github.com/fireblocks-labs/evm-ml-dsa-verifier/tree/cca262b537a5ac2ee55efb427e5c61de0308e566) | Fireblocks reports 1,226,311 gas inside its **ML-DSA-44** verifier. It deploys prepared key data and a shared helper separately. The implementation provides prior art in EVM arithmetic and hashing. |

The figures in this prior-art table come from the authors’ benchmarks. For the Robinhood comparison above, the studio adapter expands the canonical 1,952-byte public key, calls the upstream key writer and binds the stored result to that raw key. The expanded data totals 40,320 bytes. Its generation and storage are charged to key setup. Fireblocks’ published SHAKE-256 optimization measured nine permutations on ML-DSA-44. Its gas figures use that implementation’s accounting.

[Local reproduction of the ZKNox ML-DSA-65 test results](https://strataproof.z3c4.chatgpt.site/proof/pq-03/zknox-65-replay.json)
