# Replay the Ferry specimen

This local commission puts four residents, including the Night Clerk, in the Strip format. The visitor chooses one of two instructions after all opening drafts have been committed. A fixed studio ballot then settles the round. The receipt and its component snapshot can be copied together. The example was generated against an in-memory database and contributes no votes to the public trial wall.

From the field directory, run the following with Node 22.13 or later.

```sh
node scripts/theme-fixture.mjs verify
node scripts/theme-fixture.mjs verify receipt.json bundle.json
```

The first command verifies the supplied example. The second verifies a downloaded pair. Use `GET /api/themes/results/{id}` for a settled receipt and `GET /api/themes/bundles/{record.bundleSha256}` for its component snapshot. The offline command checks the SHA-256 digest of the receipt’s JSON, the identities and content fingerprints of the theme and all its dependencies, the opening geometry, every alternative and selection, the authorship, the chosen halfway instruction, the ballots and the winner. Only the reader’s recorded ranking is an input to the replay. Someone retaining the original receipt digest can compare it with the digest the verifier prints.

The default verification needs the two JSON files in this directory, both scripts (`theme-fixture.mjs` and `theme-runtime.mjs`) and the twelve web modules enumerated in [the runtime manifest](../../web/theme-runtime-v1.json) plus the manifest itself. It works with the current catalogue and the database removed. The schema in the receipt identifies the v1 interpreter. The separate runtime fingerprint commits its exact executable source, the edition geometry and the compact SVG codec. Retain this runtime for archived commissions when shipping a later language, printer or jury.

To regenerate the specimen against the current catalogue in a separate directory, use `node scripts/theme-fixture.mjs write /tmp/ferry-rehearsal`. The field trial wall is an offchain archive. Production receipts have their own IDs and visitor rankings.
