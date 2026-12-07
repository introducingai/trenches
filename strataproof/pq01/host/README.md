# Hosted PQ-01 replay

The hosted pilot runs the two fixed strategies in the reference kit on one fresh commission. A successful freeze commits the source, verifier and rules to durable storage. The next successful transition draws a 256-bit seed with Worker Web Crypto. Retries resume the same seed and cursor. The host generates all three disposable research keypairs from that public seed. Every public action is available for replay. These keys carry no permission over an edition.

The action generator differs from the supplied Python exhibit. Its SHA3-256 counter draws give 48 to 63 actions. Leaf and node prefixes, canonical JSON, odd-node duplication, ML-DSA-65 signatures over raw roots with empty context, controller checks and the evidence cost formula match the reference. For each submission, all four reference failure classes must be rejected. Checks establish authorization evidence for a finite fixture. Expiry, revocation, gas and onchain consumption require additional evidence.

## Run the fixed campaign

With Node 22 or later, run from the directory containing this README. The checked-in bundle permits offline replay without installing packages.

    node run-due.mjs --inspect
    node run-due.mjs --run

The runner checks the pinned release before advancing it. The empty POST operations are freeze, draw and run. A successful run step signs and verifies at most two batches, then conditionally advances the durable cursor. Concurrent attempts may recompute work, but only one cursor update commits. Repeating the completed commission returns the same receipt. Once complete, the runner reads the public receipt and independently checks it against the local programs.

To replay a downloaded receipt without network access, supply the evidence SHA-256 published in the board or a trusted copy. The digest covers compact JSON serialization of the evidence object in its published property order.

    node replay.mjs receipt.json EXPECTED_EVIDENCE_SHA256

The hosted ledger is at /api/proof/pq01. The frozen rule digest and the actual program fingerprints are at /api/proof/pq01/rules.json. The receipt contains the public spec and two reference-shaped entries, suitable for an independent ML-DSA implementation. All generation, signing and verification take place inside the hosted Worker. This is a studio pilot, with a single coordinator controlling code deployment and the random draw.

The browser-compatible bundle comes from the versions in crypto/package-lock.json. To reproduce it, run npm ci and npm run bundle inside crypto/. Tree-shaking retains the SHA3 and ML-DSA implementation. The third-party licenses accompany the bundle.
