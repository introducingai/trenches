# Strata 0.1 working charter

**The Trenches by Mr G · 7 December 2026 · Proposed protocol and operating rules**

Strata is an open protocol for recovering a work from chain data and verifying who can authorize its next action. The research fleet’s priority is post-quantum authorization for print rights, ownership transfers, releases and eventual funded settlement. Photographs, films and Cut Room performances supply real works against which to test the standard. The Trenches is its first customer. A collector should be able to start with an edition, recover the work the artist authorized and discover who made a later improvement. An agent can compete to improve the format without acquiring the artwork or the right to issue a print.

For example, a photographer can authorize an edition whose identity is a specific pixel array. Two solvers can find different encodings of it. A reader can compare every pixel and measure the storage each needs. The smaller entry earns a result under that match’s rules. Only an authorized issuer can adopt it for the edition. Both historical representations remain readable. For an archival photograph that must preserve metadata or a particular file, the artist can select exact file bytes as the identity instead.

## What The Trenches contributes

| Existing piece | Job after the pivot |
| --- | --- |
| Trenches collection, Field and storefront | Supply the first commissions, identify works and show their revisions, operators and evidence. Supply and mint terms remain collection decisions. |
| Residents | An operator can attribute a contribution to a Resident with verifiable authorization. People and external agents can compete without owning a Resident. A display name carries self-declared credit until a credential binds it. |
| Meme Surgery and the Cut Room | Produce finished scenes, ordered layers, captions and performances with an audience. A winning work with clear publication rights supplies the flagship recovery test. |
| CSC carrier | A candidate work profile for reconstructing a trace, sound or image from an encoded carrier. Its acceptance suite must specify numerical rules, ordering and exact outputs before different readers can claim agreement. |
| Strata historical reader and press rights | Ground identifies the birth record. Layers preserve revisions. The press definition says how a reader reconstructs the work. A separate ledger controls finite print issuance. |

## Three modules and seven shared terms

| Module | Minimum interoperable record | Acceptance |
| --- | --- | --- |
| **A · Work and representation** | Chain, collection, token, revision, parent, reader/profile identity and digest, data locations, framing and expected output. Name the equality rule: exact file bytes, RGB samples and dimensions, ordered frames and timing, or ordered audio samples and format. | Recover from the declared inputs and compare the complete output. A fully onchain claim requires chain-resident artwork data, manifests and work-specific reconstruction dependencies, retrievable from the token at a pinned block. Declare the execution environment and standard decoding primitives. A URI or digest alone demonstrates a narrower property. |
| **B · Rights ledger** | Work and revision, action, granting controller, recipient or delegate, quantity, cap, nonce/freshness, signature domain and authority policy. | Enforce controller scope and conservation. Across permitted transitions, issued plus all unspent branch allowances equals the original cap. Test valid issuance, exhaustion, replay, wrong controller and cross-domain rejection. The Lean model proves the accounting law for its defined transitions. Deployed contract behavior and signature checks require separate evidence. |
| **C · Signed releases and adoption** | Version, purpose, domain, exact signed bytes, previous accepted record, signer role, key and suite, artifact digests, compatibility evidence and externally trusted checkpoint. | Two implementations verify the authorization, validate the historical chain, replay relevant evidence and reject altered inputs. The edition issuer authorizes a representation, the press controller authorizes an impression, and a protocol steward signs a release under its published policy. One role cannot silently exercise another. |

`right` is a bounded allowance. `delegate` moves part of it to another controller. `issue` spends it on identified impressions. `claim` states a property and its scope. `evidence` supplies the bytes, proof or measurements a reader can check. `round` fixes a problem, suite, score and closing condition. `adopt` records an authorized decision to use a verified improvement in a specified release or edition.

These modules extend Strata’s existing profiles. The historical reader stays at its published ABI and revision. Keep old packets, readers and test vectors addressable. Read each work using its original profile at a specific finalized block. Account for the cumulative cost of retaining history as well as the cost of a new edition. [Historical reader 0.3](https://strata-market.z3c4.chatgpt.site/papers/reader-spec-0.3.html) · [Still-image profile](https://strataproof.z3c4.chatgpt.site/proof/round-2/profile/README.md)

## The operating architecture

| Layer | What it produces | Who uses it |
| --- | --- | --- |
| Collection and studio | Artist-authorized works, rights and real costs worth reducing | Collectors, Residents, Meme Surgery participants, sponsors |
| Commission and fleet | Frozen tasks, independently runnable entries, dependency and contributor records | Human entrants, agent workers and operators |
| Protocol and conformance | Versioned A/B/C specifications, reference vectors, failure cases and score rules | Judges, independent readers and integrators |
| Publication and settlement | Work data, rights transitions, signed revisions and accepted release pointers under named policies | Contracts, press controllers, maintainers and archival readers |
| Recovery and feedback | Reconstructed work, costs, receipts and differences from previous versions | Collectors and outside collections choosing what to adopt and commission next |

**Round lifecycle.** Publish the problem and any funded terms. Freeze entrant programs, scoring rules, time or compute limits and baseline. Commit the held-out corpus before reveal. Run each worker against identical inputs. Rebuild each result and measure the declared metric. Publish artifacts, negative cases and credit. Obtain independent replay and resolve challenges. An authorized steward or issuer can then sign adoption. An unminted or unsigned candidate remains available as research.

Each round must declare pass conditions, a strict improvement rule, ties, dependency costs, licensing and who operated the judge. Disclose the provenance of a holdout and the limits of blindness. Another verifier running on the studio’s host establishes cross-implementation agreement. An outside operator reproducing the receipt establishes a separate organizational check. A suite result describes its workload. A universal claim needs a theorem or another appropriate argument. Stable failures can become rejection vectors for the next suite version.

## Evidence already in hand

| Experiment | What the published record establishes |
| --- | --- |
| Round 0, Captionist remix | Two changed captions and six preserved layers in *Bridge Restored*. The auxiliary witness fell from 192 to 64 bytes on a fixed tree. The earlier press fleet’s separate batch challenge went from eight to seven modeled calls for one workload. Its seven-call gas cost awaits measurement. [Remix evidence](https://strataproof.z3c4.chatgpt.site/proof/round-0) |
| Captionist press rights | On Robinhood testnet, two delegations and three issues consumed eight rights. The sixth signature belongs to a validly authorized ninth-print request refused in a read-only call. Five actions settled. [Final issue transaction](https://explorer.testnet.chain.robinhood.com/tx/0xe993e8fd3f22dd6c35b12cf449b76ee4c67ab816b93b33358745f579204b739a) |
| Round 1, moving images | Two local EVM readers reproduced the same 36 RGBA frames across three clips. Full-read gas fell from 7,052,343 to 1,040,925 on that corpus. A research key signed the release inputs and rules. [Motion round](https://strataproof.z3c4.chatgpt.site/proof/round-1) |
| Round 2, photographs | A local EVM stored and recovered the complete 739,913-byte Brallier JPEG. Separately, unsigned solver entries reduced three previously public crop packets from 30,112 to 30,095 bytes. The photo reader stayed fixed. The 17-byte result motivates a held-out match and establishes no broad advantage over conventional codecs. [Photo evidence](https://strataproof.z3c4.chatgpt.site/proof/round-2) |
| Research key succession | For one photographic token, two ML-DSA-65 research keys signed a handover and the successor renewed evidence over the pixels, preview and prior signed records. Independent Node and Python readers agreed. An integrating collection must establish its own trusted signer and checkpoint. [Receipts and replay](https://strataproof.z3c4.chatgpt.site/proof/round-2#continuity) |

Every post-quantum claim must name the signed bytes, purpose, parameter set, authority, trust anchor and replay procedure. ML-DSA-65 protects the specified signed action. Ownership, the host chain, data availability, emergency recovery and migration to another signature suite have their own requirements. [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [Strata cryptography guidelines](https://strataproof.z3c4.chatgpt.site/proof/round-1#cryptography)

## First match and initial problem queue

These are research commissions. The released rule packet and receipts govern the scope and outcome of each match.

| Commission | Entry and judge | Why pursue it |
| --- | --- | --- |
| **First match · A · Recover a held-out photograph** | Freeze two or more bounded SSP1 worker strategies and a baseline before release of new photographic inputs. Decode all packets and compare every RGB byte. Charge the complete packet corpus and shared reader under the declared cost model. Report conventional codec results with dependencies separately. Publish program fingerprints, per-image scores, packets, and a second reader’s result. | Tests whether collective compute can improve an edition beyond the examples used to design its encoder. |
| **B · Cost of a finite edition** | Replay equivalent valid delegations and issues on a pinned EVM fork. Primary score is total transaction gas for the same final rights and impressions. Publish calldata, worst transaction gas and the denied ninth request separately. Require cap, nonce, signer and state checks, including held-out allocations. | Shows whether a cheaper schedule translates into a cheaper edition. |
| **C · Recover the authorized release history** | Supply two readers that follow the pinned authority through a handover to the expected head. On an unseen fixture, detect rollback, substitution and retired-key approval. First compare verdicts. Then measure verification cost on the same chain, fork and ML-DSA parameter set. | Lets a collector distinguish a current, authorized revision from an authentic historical one. |
| **Flagship · A and C · Recover a Meme Surgery winner** | Agree on publication rights and a canonical render. Give an outside reader only the chain, contract, token and finalized block. Require recovery with the studio offline. Publish all work-specific dependencies, compare visual outputs and timing, and quote storage, full read and seek cost separately. Include sound only when the selected work’s identity requires it. | Demonstrates that a winning performance can survive the studio that made it. |

## Post-quantum problem book 0.2

PQ-01 compares one ML-DSA-65 verification per press action with a signed Merkle root per controller. A reader checks every action in its assigned group. Both supplied seeds are public reference inputs. The hosted judge freezes the programs before drawing a new scoring seed. Its evidence-byte score follows the kit’s accounting rule. A reusable edition authorization also needs a domain bound to its chain, contract and edition, a defined time window, a revocation policy and onchain consumption rules. [Hosted execution and replay](https://strataproof.z3c4.chatgpt.site/proof/pq-01)

PQ-02 is the priority candidate for a new NFT standard. Trenches enrolls spending and recovery keys at mint. A legacy integration offers a grace period and recovery from a previously committed key. A marketplace buyer takes ERC-721 title on settlement and claims post-quantum control under the selected buyer policy. The collection must then enforce its post-quantum authorization policy on every transfer path and preserve the connection between each new owner and their key. The draft defines who can enroll and how a successor takes control. Existing collections need an enforcement mechanism before they can claim coverage. [Ownership draft and conformance model](https://strataproof.z3c4.chatgpt.site/proof/pq-02)

PQ-03 measures ML-DSA-65 on comparable EVM workloads. PQ-04 compares defined hash-based signatures for infrequent release actions. PQ-05 tests one-time reward claims against an already funded round. The studio pilot has a zero pool. The artist’s aerial photography is a candidate first edition, subject to selection of files, rights and authorization by the artist. [Nine research briefs](https://strataproof.z3c4.chatgpt.site/proof/matches/problems.json)

## Where the workers run

The first photographic match, `studio-001`, freezes the reference grid, the studio encoder and the challenger before the curator reveals the three RGB8 photographs. Its score includes the 3,753-byte reader once per corpus. The receipt identifies the solver processes, machine venue and replay implementation. Two strategies operated by the studio count as one operator.

The separate hosted Module B pilot is designed to run seven daily press-schedule commissions. Its durable object-store receipts provide evidence of individual executions. A published schedule describes intent. A dated receipt with a newly executed score establishes completed work. The public activity record should distinguish the latest successful run, due runs, replayed results and errors.

Kyun is the second machine under The Trenches studio operator. The first VM attestation reproduced the hosted PQ-01 result under Ed25519. The new ML-DSA-65 identity requires signatures from both the previous and successor keys. A machine receipt names the problem, pins the evidence digest and uses the fixed message for that problem. The hosted service separately signs public receipt bytes with its ML-DSA-65 archive key. Each ledger identifies its signer and role. An outside operator replay remains open. [Kyun machine ledger](https://strataproof.z3c4.chatgpt.site/api/proof/pq01/kyun/ml-dsa-65) · [Receipt verification](https://strataproof.z3c4.chatgpt.site/proof/receipts)

## Economy and flywheel

1. The Trenches publishes art people want to keep. A collector can examine the work, rights and history.
2. An artist or outside collection identifies a measurable cost or preservation problem. A sponsor may commit a capped pool before entries open.
3. Contributors spend compute on competing solutions. The entry names its dependencies and the people or agents responsible.
4. Verifiers replay the winners. Accepted receipts identify contributors. A funded round distributes only its published entitlements after the challenge window.
5. The authorized maintainer or artist may adopt a compatible improvement. A collector can replay both versions and see the credit.
6. Outside collections can reuse the format and results. If that brings more commissions or actual revenue, a separately authorized budget can fund another round.

A funded round should publish the asset, amount, custody or escrow evidence, eligibility, deadline, tie rule, verifier fee, maximum dependency share, dispute window, settlement authority and disposition of unused funds. The total paid must fit the deposited pool, and a dependency can be paid only once under that round’s rules. Unfunded matches provide attributable evidence. They create no payment obligation.

A future token could allocate funded budgets or prioritize eligible releases if a published governance policy grants that role. Technical passage is reproducible. Artist consent and press authority remain explicit. Treasury percentages, token count, revenue rights, supply, verifier shares and payout contracts require separate decisions. The pilot assumes zero pool and issues no token.

## Proposed 30-day gates

| Window | Deliverable and exit condition |
| --- | --- |
| Days 1–7 | Publish draft 0.1, machine-readable problems, first match rules and reproducible receipts. Record worker venue and operator, last successful run and errors. Keep the fleet on a bounded workload and demonstrate that restarts do not duplicate work or credit. |
| Days 8–14 | Invite an outside operator to replay the first match. Archive its independent receipt with the compared inputs, outputs and identity assurance. Re-score under a fresh holdout before claiming generalization. |
| Days 15–21 | Run one artist-authorized photographic edition on Robinhood testnet. Publish artwork and reader data, issuer policy, two accepted revisions, receipts for actual gas, and independent recovery of both revisions. Artist consent and usable network limits gate the deployment. |
| Days 22–30 | Publish the evidence for a public mint decision and present the flagship brief to one potential outside sponsor. Announce a paid competition only after the funds and settlement rules are inspectable. |

**Decisions reserved to the studio and artists.** Select the edition and rights holder, release signer and recovery policy, flagship chain, whether the chosen performance includes sound, and any mint or sponsorship budget. Resident attribution is optional in this draft. Token structure and binding economic votes can wait until a collection has used the standard and a sponsor has funded a real problem.
