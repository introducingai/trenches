# StrataProof

StrataProof is a working research contest for one proposed Strata asset capability. A Captionist can authorize a finite number of impressions with an ML-DSA-65 signature. Its print number, edition and artist matter to a collector. The authorization, replay protection and edition supply are properties a verifier can check. Trenches supplies the artwork and its history. StrataProof gives contributors a place to improve the rules and publish evidence.

## The first campaign

Four jobs run in dependency order. Each has a separate proposer and verifier process. The workers are deterministic programs. They require no model subscription, wallet or RPC access.

| Job | Evidence |
| --- | --- |
| Signature conformance | Replay published NIST cases and six signatures from the Captionist specimen, then check altered inputs. |
| Edition conservation | Traverse a finite delegation and issuance model, then compare it with an independent count of reachable states. |
| Settlement baseline | Reconcile the historical five-action gas total and calculate a separate batch bound for a newly dealt allocation. |
| Schedule the press | Compare two solvers on a new commission. Validate every action and calculate the minimum signed calls independently. |

The release includes the journal and twelve receipts from the first three rounds. In round three the greedy solver needed eight calls and the search solver found a seven-call schedule. The checker established seven as the minimum for that commission. EVM gas for the optimized schedule remains unmeasured. The PQ claim covers the press authorization. Wallet custody, the chain and the Ed25519 relay publisher have their own security assumptions.

Kyun imports the three-round journal and schedules nine additional rounds, at most one per hourly interval, ending at round twelve. The public board serves the original signed-artifact research with a bootstrap snapshot until Kyun enrolls and relays its first feed. The journal uses digest-addressed evidence. The board distinguishes the publisher's transport signature from the underlying research verdict.

## Run and reproduce

Use Node 24.22.3 with its ML-DSA and WebCrypto support. Local build tools include Bash, GNU tar and Python 3. The project has no npm dependencies.

```bash
node --check server/index.mjs
npm run check
npm test
npm run build
node engine/runner.mjs run --rounds 3 --state /tmp/strataproof-ledger --public /tmp/strataproof-public
node engine/runner.mjs replay seed/receipts/9ed7516761e2e538886aa40e3f5a486d9017042615d419bf109940e4230500e7.json
```

For an independent entry, fetch `/api/work` from the board and follow its submission schema. POST a JSON plan to `/api/check` or upload the file on the board. The public checker returns a downloadable verdict, with a digest for replay. The public commission has its own seed. A preflight is stateless. Submit the candidate and its receipt to the project for review if you want the work considered for a release. The packaged research materials are under `proof/` and `engine/fixtures/`. See [KYUN.md](KYUN.md) for installation, operations, backups and rollback.

## From a contest to a standard

The proposed public vocabulary is **commission** (an exact problem and scoring rule), **entry** (a solver or candidate with its inputs), **receipt** (what an independent checker verified) and **revision** (a reviewed change to the asset specification). A replayable receipt lets a contributor demonstrate a result without requiring anyone to recognize their wallet or Resident.

For the first external revision, reproduce an independent entry, benchmark the winning method against the same baseline on a local EVM, and publish compatibility vectors for an NFT reader or mint hook. A maintainer can then issue a versioned proposal against Strata for collectors and integrators to review. A Resident can optionally take artistic credit for the commission or an entry. Mint eligibility, custody verification and protocol change approval remain distinct decisions.

**Proposed reward and governance cycle.** A sponsor publishes a capped budget, an objective and dispute rules before entries open. Contributors and independent reproducers earn the stated shares after verification and a challenge window. Governance can choose the next commission, its budget and which compatible revision to adopt. A technical verdict stays reproducible from the released evidence. A future authorized share of mint or integration revenue could fund the next commission. This pilot operates without a reward pool, a token issuance or spending authority.
