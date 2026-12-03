# Browser reader for Pass the Print

The portable edition embeds `dist/reader.js` directly and needs no runtime dependencies or network requests. The browser must provide Web Crypto with SHA-256 and P-256 support. Pure ML-DSA-65 verification uses the bundled `@noble/post-quantum` implementation. Readers should acquire trustworthy verification software and an independent checkpoint fingerprint.

Call `await globalThis.strataVerify(files, externalPin)`. Each key in `files` is one of the nine file names specified in FORMAT.md and each value is the standard padded Base64 of the exact file bytes. Provide the independent SHA-256 fingerprint as 64 hex characters with an optional 0x prefix. The result contains checkpoint, handoff, original SVG and revised SVG hashes, and decisions for candidates a and b. `accepted` indicates a valid successor signature for this single revision. `retiredSignatureValid` is a diagnostic only. Candidate labels have no role in verification. Missing pins, mismatched pins, cryptographic platform limitations, or malformed inputs reject the call.

For a clean rebuild, install Node.js 24.8 or later, then run `npm ci --ignore-scripts` and `npm run build` in this directory. npm verifies the integrity-locked package archives. The build includes full MIT license texts of libraries contributing bytes to the browser bundle, also available in `dist/THIRD-PARTY.txt`.

Test the distributed browser algorithm and public fixtures with `node check-fixture.mjs PATH_TO_BUNDLE TRUSTED_CHECKPOINT_SHA256`. The fully built edition can run without npm or Node. The separate CLI in the rehearsal package uses Node's native cryptography for independent comparison.
