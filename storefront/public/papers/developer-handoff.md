# Developer handoff
Companion to the Strata artist guide · 8 December 2026

## Receive the studio package
Collect the statement, trait sheet, contact sheet, source masters, rights worksheet, approved birth output and one approved evolved output. Identify each external asset and the output that requires it.

## Freeze a reproducible press
Document recipe encoding, allowed values, coordinates, sample format, deterministic arithmetic, errors and their precedence. Preserve the exact definition and dependencies. Supply a golden vector with input bytes, expected output bytes and SHA-256. Add a refused-input vector.

Confirm whether the implementation supports Strata-1 reader 0.3 or a narrower study ABI. The public reader specification fixes selectors, tuples, commitment encodings, pagination and error behavior. Match its revision before decoding.

## Specify authority
Identify the creator, accepting principal and transaction submitter. Define the action signing domain, parent, nonce and duplicate-credit rules. State the effect of ownership changes and expired or revoked grants. Publish witness members, threshold and key custody arrangements for each applicable epoch.

## Rehearse the actual edition
Record chain ID, collection, token, block hash and depths. Retrieve the seven parts and check their hashes. Recompute commitments with the declared encoding. Run the selected press and compare exact section bytes.

Append another layer and read the older depths again. Try stale, duplicate and unauthorized actions, a transfer and revoked delegation where supported. Test missing exhibition assets. Measure realistic RPC gas and data limits. Keep the evidence and commands with the release.

## Describe verification precisely
Use the shared Recorded / Replayed / Witnessed table. Name who wrote each implementation and whether a blind outside implementer has reproduced it. A matching hash of a downloaded PNG alone establishes file identity.

Before publishing, agree fees, royalties, support, curation, key custody and submission handling with the artist. Record unresolved terms explicitly.

[Read the public Strata-1 specification](https://strata-market.z3c4.chatgpt.site/papers/reader-spec-0.3.html) · [Evidence claim table](https://strata-market.z3c4.chatgpt.site/papers/claims.html)

## Separate profiles and release evidence
Record the exact chain, deployment, reader revision and carrier definition for the collection. The earlier display canaries (chain 4663) and the Genesis pair (testnet 46630) are different deployments. A successful test against one does not validate the other.

Keep historical CSC identifiers and frozen definition bytes unchanged; use Strata 0x Carrier for current public naming. Do not silently migrate hashes during a branding update. New algorithms require explicit versioned definitions.

Treat indexed ownership as an observation with a block hash, timestamp and freshness state. Never substitute the last cached owner for a fresh verified claim. Test unsupported profiles, RPC failure, reorg recovery and transfer/custody rules before exposing holder actions.

Publish the implementation author, exact command, source revision and result for each replay. Track independent reproduction and public-chain reproduction separately. Proposed StrataProof authorization is a separate module: do not claim it replaces chain signatures or upgrades an existing token without an explicit integration.
