# Proposed first steward appointment for Strata

**Draft for the project to ratify.** The evidence identifies a tested press on Robinhood Chain Testnet. The [public press page](https://strataproof.z3c4.chatgpt.site/proof/pq-01/adoption) describes the packet as prepared for signature. The [reviewed draft PR](https://github.com/introducingai/trenches/pull/17) at `53f9ff4` contains neither a steward appointment for this release nor its detached adoption signature. This template grants no office. A reader can already check the unsigned, eight-line statement and its evidence. [Candidate](../adoption/release/candidate.json) · [Statement](../adoption/release/statement.txt) · [Release checks](../adoption/release/README.md)

## Who can make the first appointment?

The project must identify who already has a mandate to set Strata’s release policy. The proposed first ratifier is the project’s publicly recognized founder or governing body **if it can document that mandate**. Record the name, decision rule, authority evidence predating the candidate steward key, and the pre-existing public channel through which the decision can be authenticated. If those are missing or disputed, keep the seat vacant and the packet unsigned. A repository edit, ownership of the proposed key or operation of Kyun alone supplies no such mandate.

Have the ratifier publish a signed, dated resolution through its established channel and an immutable public copy. Independent readers should be able to verify its signature against a previously authenticated identity or roster. The resolution names the authority that may subsequently appoint, suspend, replace and revoke a steward, its required approvals, and a recovery procedure if that authority itself loses quorum. Disclose every person who holds multiple roles. Keep the appointment, steward, fleet, witness and treasury keys separate.

| Role | Authority |
| --- | --- |
| Ratifier or appointing body | Adopt the policy, designate a steward for a named release and publish changes under the ratified decision rule. |
| Protocol steward | Sign the exact release statement authorized in one checkpoint. |
| Field witness quorum | Attest eligible Field outcomes and rotate its own roster under the deployed contract. Its quorum loss can stop new attestations. |
| Edition issuer and press controller | Authorize a representation or bounded impressions under the relevant edition and press rules. Fleet workers and the evidence archivist execute and record research. |
| Treasury Safe owners | Approve treasury spending under the Safe’s on-chain threshold. Any authority over a contest pool requires separate funding and terms. |

The first release checker accepts one ML-DSA-65 steward key. A body could require additional approvals to issue an appointment, but the current eight-line statement and checker do not implement multisignature adoption. [Release verifier](../adoption/release/steward.mjs) · [Field witness contract](../../../nft/contracts/FieldWitnesses.sol) · [Working charter](../../matches/charter.md)

## Public records to complete

Publish the completed records under a stable project-controlled location, mirror the exact bytes, and link them from the pre-existing authority channel. Keep previous entries readable. Give every entry a sequence number, the previous entry’s content digest, its kind, authorizing identity and signature, an effective time in UTC and evidence of publication. Use a receipt, independently witnessed publication or another externally anchored timestamp for the order. A self-declared timestamp inside a file is insufficient to resolve a disputed order.

| Record | Fill in before using it |
| --- | --- |
| First resolution | Ratifier, prior mandate evidence, decision and threshold, authorized scope, authenticated keys/channel, log and mirror, recovery rule and effective time. |
| Appointment | Resolution reference, nominee, conflicts, release, chain, statement SHA-256, checkpoint SHA-256, SHA-256 of DER-encoded steward public key, term, approvers and publication evidence. |
| Replay and acceptance | Outside operator identity, independence declaration, replay receipt, challenge disposition, signed statement and checkpoint files, both verification results, previous accepted adoption, first publication and effective time. |
| Suspension, revocation or successor | Previous entry, affected key/checkpoint, last trusted observation, reason, effective time, authorized decision, disputed records and applicable replacement fingerprints and verification results. |

These are governance records separate from the pinned checkpoint JSON. Its verifiers require exactly the published checkpoint fields. Store dates, identities, challenges and votes in the public log.

Proposed term for the first seat covers only `strata/pq-01/testnet-press/adoption/1`, chain `46630`, with `previousAdoption = null`. End it upon first recorded acceptance, expiry or revocation, whichever comes first. Record a concrete UTC expiry before appointment. Future releases and other chains require a new authorization and a versioned verifier when their statement differs.

## Candidate, checkpoint and signature

1. **Ratifier** publishes the first resolution establishing the appointment rule. **Reviewer** compares the public packet to its pinned archive, checks credited source, license, adapter, runtime and conformance. Investigate any open interoperability or attribution discrepancy before approving its stated scope.
2. **Independent operator** downloads the exact candidate and baseline, rebuilds and replays the public testnet evidence, and publishes an attributable receipt with the operator, source commit, packet and runtime digests, commands/tool versions, block hashes, rejection results, setup and recurring costs, date and outcome. Identify any shared infrastructure or funding. A second implementation or a second studio machine is useful corroboration. Neither provides outside operation. Report disagreements publicly and resolve them before acceptance. This is a proposed release-policy gate. The pinned readers check the packet and signature, not the operator’s identity.
3. **Steward** reads the local scripts, generates and retains the encrypted ML-DSA-65 key on Kyun, and exports only the public PEM and checkpoint. **Ratifier** verifies their fingerprints and publishes the appointment under the first resolution. Readers obtain the checkpoint digest through that independently authenticated channel.
4. **Steward** checks the effective appointment, expiry, latest public log and exact bytes, then signs only the named statement. **Publisher and an independent reader** run both supplied verifiers on the same public checkpoint, key, message and signature. Publish those files, the immutable designation link, replay receipt and verifier outputs. Record the exact acceptance in the log before describing the named testnet press as adopted. [Kyun guide](README.md) · [Second verifier](../adoption/release/crosscheck.py)

The pinned verifier authenticates the statement and supplied checkpoint digest. It cannot fetch the latest governance decision, infer signer identity, timestamp a signature or enforce expiry. A cryptographically valid signature can still fall outside an appointment. Compare the first externally recorded acceptance against the effective term, previous head and any suspension. If the order cannot be established, label the acceptance disputed.

## If a key is lost or compromised

The appointing authority publishes an immediate suspension notice identifying the affected key, scope and last trusted checkpoint. Pause acceptance of new records under it and flag signatures with uncertain ordering. Preserve prior receipts and publish the review outcome. Republish an affected release with a fresh authorization if its provenance cannot be established. Withdrawal of an endorsement changes its recorded status. It cannot reverse a mined transaction or disable a deployed press.

For planned rotation the retiring and incoming stewards can acknowledge the handover. The appointing authority ratifies a fresh key and checkpoint and sets nonoverlapping effective times. For loss, refusal or compromise use the ratified recovery rule independently of the old key. If the ratifier also loses quorum and lacks an authenticated recovery path, keep the office vacant and explicitly re-establish a trust root before any later acceptance. Keep encrypted key backups under the steward’s control and the passphrase separate. Public notices contain only public evidence.

## Where a testnet adoption ends

This release covers the identified prepared-key press and deployment on chain 46630. The existing wall and NFT contracts, Field quorum, issuance rights and treasury keep their own authority. Existing records remain verifiable under their original rules and signatures. A change to a new wall profile, verifier, signature suite or chain needs a separately approved release with a new domain, chain/address, runtime and history link.

Before proposing a production migration, identify the affected holders/controllers, funding for key preparation, an independent source/build and conformance review of the adapter and verifier, and an outside replay of deployment, ownership, cap, expiry and recovery behavior. Publish the opt-in or transition authority, old-to-new references, replay separation, treatment of outstanding batches and unspent rights, and reconciliation preventing duplicate issuance. Rehearse the transition on testnet and demonstrate historical reads before asking those authorities to approve production. If any legacy authority or balance cannot be represented safely, keep that edition on its existing contract and identify the limitation.
