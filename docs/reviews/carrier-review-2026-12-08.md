# Strata 0x Carrier review — 8 December 2026

## Verdict

The existing carrier specimens reproduce correctly. Collection-wide audio integration is not implemented in the reviewed mint candidate. Do not claim every NFT design has a working carrier yet.

Reviewed main bc9c62a through naming branch 5594936, plus the Gen 0 catalogue and mint candidate at 5e7786c. These are source/local-EVM findings, not a production-chain certification.

## Evidence

- Generated every current candidate design: 4,000 trench records and 4,000 Gen 0 resident records. All generated without exceptions, with 4,000 distinct SVG hashes in each cabinet. None contains the checked audio/carrier metadata fields. See the adjacent JSON and reproducible coverage script. This scan checks metadata exposure; it does not establish audio functionality from SVG uniqueness.
- PublicTrenchesMint._uri returns name, Field design and PNG image, with no audio discovery. TrenchesGround supplies a section/recipe archive, not an audio decoder.
- FounderStudy: Graft and Lobo, depths 0 and 1, reproduce byte-for-byte between Solidity and Python. All four computed hashes match proof/hashes.json. Unauthorized practice, repeated practice, unavailable future depth and unchanged historical birth are checked by the existing runner.
- Billposter: the witnessed-prints local-EVM test passes. Python encoder and JavaScript reader agree over the entire birth and practice WAV. Receipt, maker, quorum, changed image and repeated credit checks run in that test.
- Independently flipped header, middle and final bytes: rejected at both Billposter depths. Substituted token, chain and depth: rejected at both depths (12 negative checks).
- All six WAVs are stereo PCM16 at 48 kHz with no samples at the integer clipping limits. Founder files have 512 frames (10.67 ms); full Billposter files have 49,152 frames (1.024 s). Peaks: Graft 21,626/22,117; Lobo 8,064/8,184; Billposter 16,516/17,006. These are signal checks, not listening or physical-oscilloscope certification.

## Findings, ordered by impact

1. **Collection coverage is absent.** Full birthInputs() has no design parameter: it traces one fixed eight-edge Billposter sheet and surveys edition(3003,2). The rehearsal attaches it to Resident token 1. FounderStudy accepts only IDs 1 and 2. Reusing those methods for the whole collection would repeat a study, not encode each design.
2. **A carrier is not currently a complete NFT image.** Founders carry frozen XY traces; Billposter carries a torn-sheet trace and a 100-column chamber survey. Colours, costume, full SVG composition, PNG pixels and meme artwork are not reconstructed from these audio samples. An artwork hash binds identity but does not reconstruct omitted image data. The new Gen 0 anatomy generator has no traced-carrier mapping in the reviewed branch.
3. **Incomplete lite input could pass silently — fixed on this review branch.** Array.forEach skips holes. A sparse 1,024-slot array previously produced a valid-looking, silent WAV. Indexed validation now rejects every missing coordinate. Two regression tests cover sparse arrays, one missing sample, invalid values, length, typed arrays, stereo order and limits. The existing calibration digest remains unchanged.
4. **Founder tests printed hashes without asserting the checked-in golden file — fixed.** The runner now asserts all four recorded hashes, so future shape drift fails automatically.
5. **Replay is not independent authentication of an arbitrary snapshot.** The full reader checks bytes and supplied commitments. Trusted chain/collection/token/matrix and canonical block anchoring remain necessary. A self-consistent invented snapshot is not provenance. The existing snapshot helper checks canonicality, and the rehearsal checks authorized layers, but these are separate from offline byte verification.
6. **Evolution has a deliberate bound.** Full-carrier audible deformation uses min(depth,12). Later depths retain distinct descriptor/head commitments but do not increase that deformation. This should be an explicit artistic policy before launch.

## Completion gates for every design

1. Select and freeze the production Gen 0 catalogue revision. Define the carrier's promised expression: contour/material signature, or full reconstructible image. Do not equate these.
2. Build a deterministic design-to-carrier adapter using the selected resident geometry and its actual paired trench. Bind chain, collection, token, design ID, catalogue revision, renderer, artwork digest and carrier profile. Token IDs and design IDs must stay distinct through reveal.
3. Publish discoverable carrier metadata and a reader route for every minted pair. Preserve old profile decoding and historical states.
4. Sweep all 4,000 pair assignments: finite/bounded coordinates, independent encode/decode agreement, artwork/design binding, missing-input rejection, repeated carriers, malformed files, wrong-token swaps and history stability. Visual review must check recognizable correspondence across every trait family; byte equality alone is insufficient.
5. Verify representative mint/reveal/transfer flows on testnet, then independent reader and browser/audio playback. No claim of production readiness until these gates pass.

## Reproduction

From the repository root:

```sh
node --test nft/profiles/strata-0x-carrier-resident/lite-input.test.mjs
PROOF_OUT=/tmp/founders node nft/profiles/strata-0x-carrier-resident/proof/run.cjs
STRATA_0X_CARRIER_ARCHIVE_OUT=/tmp/billposter node --test nft/test/witnessed-prints.mjs
node docs/reviews/carrier-coverage.mjs /path/to/checkout-at-5e7786c
```

No live transactions or production changes were made.
