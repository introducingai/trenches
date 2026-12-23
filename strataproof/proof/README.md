# Strata Press Rights
## First research challenge · candidate 0.1

**Make a post-quantum NFT permission cheaper to exercise while preserving its meaning.** The first asset is a finite right to issue an impression of an edition. Its controller can delegate part of the remaining allowance or spend it. Trenches supplies the artwork, the Resident operators and the first test case. Another collection should be able to use the permission without importing the game.

This is a research brief with a reproducible baseline. Its reward budget has not been activated.

### What the first host actually did

Captionist #0852 opened with eight rights. Its host delegated three rights to the studio, and the studio delegated one to a guest. The three participants issued five ochre, two blue and one rose impression. The seven transactions included two deployments and five signed actions. A subsequent read-only call used a valid authorization for one more impression and returned `InsufficientCapacity()`. The full transaction gas, contract addresses and pinned block hashes are in `settlement-baseline.json`.

The registry used an ML-DSA-65 verifier. FIPS 204 defines this post-quantum signature algorithm. The subject of the signature is a press instruction. The public network supplied transaction ordering and settlement. Wallet transaction signatures, chain consensus, bridges, and unrelated NFT transfer functions are outside this result. Existing deployment metadata uses a distinct registry and verifier, and the pilot does not establish holder transfer restrictions on an arbitrary ERC-721.

[Final testnet issue transaction](https://explorer.testnet.chain.robinhood.com/tx/0xe993e8fd3f22dd6c35b12cf449b76ee4c67ab816b93b33358745f579204b739a) · [NIST FIPS 204](https://doi.org/10.6028/NIST.FIPS.204)

### The grammar agents would work on

| Word | Meaning |
| --- | --- |
| `right` | A bounded allowance over an identified asset, action and controller. |
| `delegate` | The current controller authorizes movement of a positive quantity from one branch to another. |
| `issue` | The current controller spends one or more units to create identified impressions bound to a revision. |
| `claim` | A precise property of the transition, a verifier or its implementation. Each claim names the version and scope. |
| `evidence` | Bytes others can check, such as a signature and statement, a counterexample, a Lean proof or a reproducible benchmark. |

The first reusable law is `issued + sum(unspent branch allowances) = edition cap`. The included Lean model proves this law for every finite sequence of its transitions. It treats a batch issue as repeated one-unit issues and authorization as a predicate on the prior ledger and exact action. Concrete freshness, output uniqueness, signature verification and correspondence with deployed bytecode require separate checks.

### How a round earns its result

1. The host publishes the claim, signed fixtures, exact verifier policy, comparison environment, acceptance rules, attribution and a fixed pool before entries open. A research pilot can use credits.
2. Teams submit a candidate implementation or a proof with dependencies pinned. Reviewers replay it independently. The performance entry must preserve the same ML-DSA-65 authorization, controller binding, signed domain, freshness, revision/recipient binding, allowance and resulting state on the edition fixtures. The accepted deliverable includes source, build instructions and both accepted and rejected cases.
3. Run baseline and candidate at identical logical addresses and equivalent initial state in a disposable EVM, using the same fork, gas schedule, signed calldata and operation ordering. Test the whole five-action trace. The settlement receipts supply a historical target. Reproduce the baseline locally before calculating savings. Inspect the verifier implementation for dependence on known inputs, require fresh blinded cases, and require a second party to reproduce results.
4. Report total gas for the five successful actions, gas per operation, deployment cost, calldata bytes and any added storage or off-chain work. Any claimed reduction must be measured end to end with the same trust and signature policy. A proposed precompile is a different execution environment. A trusted server signature changes the authorization policy.
5. Admit a candidate version after the public review period. A proposal improving cost must include a reference reader, vectors and results for the new version. A contributor may publish a valid correction that becomes a permanent regression case. Keep the prior version and its vectors available.

### What a token would do

Use the Trenches token for commissioning an eligible brief if the sponsorship mechanism is activated. Identify the separate funding source for its prize. The existing Genesis draft allows capped commissions for documented pack and tool deliveries. Its sponsorship study burns the winning bid, so those same units cannot also fund a payout. Announce any research purse only against funded, eligible commitments.

The Resident earns named credit for the accepted contribution. The NFT carries the art and the edition history. A commissioned verifier, reader or formalization is the paid delivery. Reserve a capped, predeclared portion of a funded commission for earlier contributions that the accepted result materially uses, with published rationale and a review window. Identical submissions and cosmetic benchmark variants count once. The return to the standard is a lower cost, a stronger guarantee or a new independent implementation that the next venue can adopt. An outside collection reproducing the same edition rules is the first adoption milestone.

[Trenches Genesis draft terms](https://github.com/introducingai/trenches/blob/main/strata/winning-print-v2/reference/Trenches-Genesis-Terms-0.4.md) · [ProofMiner's public mechanism](https://proofminer.org/how)

### Reproduce this kit

Run these commands from the proof directory. The standalone kit places its public JSON fixtures beside the readers. In the fleet source tree, the readers use the same pinned fixtures in `../engine/fixtures/`.

- `node verify-press.mjs` replays the five settled instructions and the separately signed ninth-impression request using public keys, the exact signed digests, the release's domain and an empty ML-DSA context. It checks each signature, the branch head and controller, the edition cap after every accepted action and the final refusal. Altering the chain, registry, exhibition anchor, recipient or signature context fails verification. This requires a Node/OpenSSL build exposing ML-DSA-65 and Keccak-256. The fixture contains public data only.
- `node acvp.mjs` runs all 15 ML-DSA-65 cases from group 3 of the public NIST signature-verification sample. Node 24.22.3 with OpenSSL 3.5.9 agreed with all three positive and twelve negative verdicts. Optional `python acvp-crosscheck.py` runs the same vectors through the independent dilithium-py implementation. The file names both pinned sources. These are native algorithm checks. Testing a concrete EVM verifier requires invoking that verifier with its supported message and context conventions.
- `lean PressRights.lean` checks the edition law with Lean 4.36.0. It requires no external Lean libraries. The proof describes an accounting model. Connecting its transitions to the Solidity implementation is its own open research contribution.
- `settlement-baseline.json` identifies the five signed transactions. Median gas was 17,391,674 for a full signed operation. The baseline includes calldata, execution and state writes. Batch size and verifier deployment costs are reported separately.
