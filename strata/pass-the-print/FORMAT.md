# Pass the Print · Offline succession rehearsal v1

This profile models one work, one handoff, and one exhibition revision. Obtain the SHA-256 of the checkpoint and a trusted reader independently of the candidate bundle. The checkpoint is the start of trust for this demonstration. The original SVG comes from Captionist #0852 in a local EVM rehearsal (chain 31337). The two keys introduced here belong to a new, fictional exhibition authority. The historical artist, holder, EIP-712 witnesses, and chain did not authorize this handoff. The blue paper is a demonstration variant.

## Inputs and byte rules

A directory contains `checkpoint.json`, `handoff.json`, `revision.json`, `original.svg`, `revision.svg`, `handoff.old.sig`, `handoff.new.sig`, `candidate-a.sig`, and `candidate-b.sig`. Signatures and SVGs are exact binary files. The JSON files are UTF-8 with one trailing LF, no BOM. Keys appear in the exact order below. Use compact JSON without whitespace except the trailing LF. Reject duplicate, missing, reordered, or additional fields. All digest strings are 64 lowercase hexadecimal SHA-256 characters without a prefix. Hash the complete file for each digest. SPKI fields are the standard padded base64 encoding of the full DER SubjectPublicKeyInfo.

| File | Fields in wire order |
| --- | --- |
| checkpoint.json | `type="strata.print.checkpoint.v1"`, `work="strata:captionist:0852:print-rehearsal"`, `epoch=0`, `originalSha256`, `legacyAlgorithm="ECDSA-P256-SHA256"`, `legacySpki`, `successorAlgorithm="ML-DSA-65"`, `successorSpki`, `policy="both-for-handoff;successor-only-for-revision-1"` |
| handoff.json | `type="strata.print.handoff.v1"`, `work`, `checkpointSha256`, `epoch=1`, `policy="successor-only-for-revision-1"` |
| revision.json | `type="strata.print.revision.v1"`, `work`, `handoffSha256`, `epoch=1`, `revision=1`, `baseSvgSha256`, `svgSha256` |

## Verification

1. Require an explicit external checkpoint digest. Hash the exact checkpoint and compare. Refuse to treat a value included in a bundle as independent corroboration.
2. Check the checkpoint schema, identifiers and policy. Require the original SVG hash to equal `originalSha256` and the known historical print digest `f7e0df99fd0605b57ea593a1b63e3c5ee561a28150259c60d892f9264cd03dab`. Import exactly the two SPKI keys from this checkpoint and verify their algorithms. The legacy key is P-256 (`prime256v1`). The successor is ML-DSA-65 (OID 2.16.840.1.101.3.4.3.18).
3. The handoff must reference this checkpoint digest and the same work. Verify BOTH signatures over ASCII `strata/pass-the-print/handoff/v1`, a single LF, then all exact `handoff.json` bytes. The old signature is ECDSA/P-256/SHA-256 in 64-byte IEEE-P1363 format (big-endian r || s). The new signature is pure ML-DSA-65, empty context, 3309 bytes.
4. The revision must reference the exact handoff JSON digest, the same work, the original SVG digest and the actual revision SVG digest. Require epoch 1 and revision 1. Verify the selected candidate signature over ASCII `strata/pass-the-print/revision/v1`, LF, then exact `revision.json` bytes using ONLY the registered successor key and pure ML-DSA-65. Both candidates offer the same art and revision record. One was genuinely signed by the retired key. Its signature must be rejected under the post-handoff policy.
5. Unknown operations, other epochs, later revisions, rotations and recovery are outside this profile and must be rejected. No fallback key, algorithm, trust-on-first-use, network request or clock is required. Public files do not contain private keys.

## Reproduce offline

Use Node.js 24.8 or newer with ML-DSA support. From the directory containing the reader, run `node reader.mjs bundle EXTERNAL_CHECKPOINT_SHA256 a` and repeat with `b`. An accepted revision exits 0, rejection exits 1, and malformed command-line usage exits 2. Node's test runner can run `node --test reader.test.mjs`. To create a new disposable fixture in a fresh directory, run `node make-fixture.mjs bundle/original.svg fresh-bundle`. The output has a different authority and pin, and the generator refuses to replace a directory.

An acceptance describes only the pinned rehearsal and the supplied bytes. The profile has no trusted timestamp, globally latest head, fork choice, revocation service, ongoing recovery procedure, enforced onchain custody or authentication of who created the historical artwork. A signature verified against this checkpoint cannot establish those claims.
