# PQ-03 · Lower the gas cost of ML-DSA-65 verification

Build an EVM verifier that takes less gas than Strata’s deployed ML-DSA-65 verifier on Robinhood Chain Testnet (chain ID 46630). The same candidate must reproduce all 15 NIST verdicts, verify six Captionist signatures and pass fresh tests drawn after the solvers freeze. [Live match and entries](/api/proof/pq03) · [Machine-readable rules](/api/proof/pq03/rules.json) · [Public corpus](/proof/pq-03/corpus.json) · [Replay kit](/downloads/strata-pq03.tar.gz)

## What an entry must do

| Inputs | Contract call | Required result | Gas reporting |
| --- | --- | --- | --- |
| 15 NIST ACVP cases, group 3, IDs 31–45 | `verifyRaw(bytes publicKey, bytes message, bytes context, bytes signature)` | Reproduce all 3 accepts and 12 rejects on the original messages and contexts | Qualification only |
| 6 published Captionist signatures | `verify(bytes publicKey, bytes32 digest, bytes signature)` | Accept all 6 signed digests | Public workload subtotal |
| 3 fresh signatures drawn after freeze | Same digest call | Accept all 3 | **Ranking score** |
| 3 altered held-out inputs | Same digest call | Return false for all 3 | Qualification only |

Both calls return a single ABI-encoded `bool`. A revert, out-of-gas call or malformed return fails the case. All six Captionist signatures are valid. Five were used in mined actions. The sixth signed a ninth-print request that the edition cap correctly refused. [Ninth-print check](/proof/pq-01/press/historical-cap.json) · [NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [NIST verification inputs](https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/1422a45a43c956461c7a7284ac0d97407c757846) · [NIST expected answers](https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/9feb76ef191f386e4dc9b255219e5db2cf389159)

## Reference qualification

A reference contract reproduced **21 of 21 public verdicts** at Robinhood testnet block **162,352,296**. The RPC executed the published bytecode at a temporary address for each read-only call. The receipt pins the block hash, runtime hash and corpus digest. This establishes that both verifier entry points work on Robinhood before entrants submit their own deployments. Ranking starts with the post-freeze draw. [EVM qualification receipt](/proof/pq-03/evm-qualification.json) · [Native reference check](/proof/pq-03/reference-check.json)

To replay the 21 EVM calls from the extracted kit, use Node 24 and the included dependency lock. No wallet is needed.

```sh
cd pq03/reference
npm ci --ignore-scripts
node qualify.mjs robinhood 0x9ad4ca8
```

## Enter and replay

1. Check the fixture verdicts with `node pq03/corpus/check.mjs` from the extracted replay kit (Node 24 with OpenSSL 3.5 or later). Then run the same cases against your verifier. Deploy the candidate on chain 46630 and publish the exact source revision. Record the **SHA-256 of the deployed runtime bytes**, excluding the `0x` prefix before hex decoding. Use the bytes returned by `eth_getCode` at the deployed address.
2. Submit the deployed address, runtime digest and 40-character Git commit. Include the repository URL so another operator can rebuild the entry. The example below uses shell variables set to your actual values. Review the entry in the [public ledger](/api/proof/pq03).

```sh
jq -n --arg address "$ADDRESS" --arg runtimeSha256 "$RUNTIME_SHA256" \
  --arg sourceCommit "$COMMIT" --arg sourceRepository "$REPOSITORY_URL" \
  '{address:$address,runtimeSha256:$runtimeSha256,sourceCommit:$sourceCommit,sourceRepository:$sourceRepository}' |
  curl --fail-with-body -H 'Content-Type: application/json' --data-binary @- \
    https://strataproof.z3c4.chatgpt.site/api/proof/pq03/entries
```

3. Registration stays open until the first successful freeze, which can occur from **December 10, 2026 at 12:00 UTC** (09:00 in São Paulo). At least one submitted runtime must still match at the selected Robinhood block. The freeze records the roster, runtime digests, block and any excluded entries. A separate draw then obtains fresh randomness from the coordinator’s cryptographic random generator. The draw generates the same three new signed cases and three altered controls for everyone. The roster cannot be extended after the freeze. [Held-out data after the draw](/api/proof/pq03/held-out.json)
4. After the draw, advance the candidate with `POST /api/proof/pq03/score/<address>`. Each successful call records one case. Once the run completes, use its receipt link in the match ledger to check individual verdicts and gas values.

## What the gas score means

The ranking score is **total verification gas across the three fresh valid signatures**. Each entry must match all 27 expected verdicts and use less gas than the historical verifier across the three ranked signatures to demonstrate an improvement. Since the three ranked signatures are generated after the freeze, solvers must handle inputs they could not prepare for in advance. The receipt also reports gas for the six public Captionist signatures and a combined nine-signature total. These two figures let operators track changes in the known workload and estimate aggregate verification cost.

A fixed meter calls the deployed candidate and the historical verifier on identical digest inputs at the same pinned Robinhood block. It uses EVM `STATICCALL` through a read-only RPC request. The NIST cases exercise variable-length messages and contexts on the candidate. The historical Strata verifier accepts 32-byte application digests. As a public calibration, the historical verifier accepted the first Captionist signature at **14,034,834 gas** in one read-only call. [Historical verifier](https://explorer.testnet.chain.robinhood.com/address/0xB758993b30a4Ac00dDd45592551a6d35C33388d6) · [Pinned baseline observation](/proof/pq-03/baseline-observation.json)

These readings measure the call into the verifier, including the work it calls. Transaction calldata, deployment, key preparation and press settlement have separate costs. Publish the compiler settings, helper contracts and any key preparation alongside the candidate for operators estimating a complete transaction.

## Published prior art

| Implementation | Published measurement and scope |
| --- | --- |
| [ZKNox ETHDILITHIUM, ML-DSA-65 revision](https://github.com/ZKNoxHQ/ETHDILITHIUM/tree/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046) | ZKNox reports about 1.54M gas in its packed verifier benchmark. It uses precomputed public-key data and a shared Keccak permutation helper. This is the directly relevant parameter set. |
| [Fireblocks Labs EVM verifier](https://github.com/fireblocks-labs/evm-ml-dsa-verifier/tree/cca262b537a5ac2ee55efb427e5c61de0308e566) | Fireblocks reports 1,226,311 gas inside its **ML-DSA-44** verifier. It deploys prepared key data and a shared helper separately. The implementation provides prior art in EVM arithmetic and hashing. |

Both figures come from the authors’ benchmarks. PQ-03 records its own results using the common Robinhood meter and the frozen ML-DSA-65 workload.
