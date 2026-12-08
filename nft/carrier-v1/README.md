# Strata 0x Carrier — design-bound portable profile v1

This candidate connects every design in the frozen 4,000-pair cabinet to a deterministic stereo WAV, exact artwork, and externally verifiable identity. It is a portable birth carrier, not a deployed mint or a replacement for the earlier carrier proofs.

## What is in the file

A standard stereo PCM16 WAV at 48 kHz contains a 512-frame geometric cycle repeated 96 times (1.024 seconds), a canonical identity descriptor, and the complete original SVG. The image layers inside the resident SVG remain embedded. Reading the `s0ar` chunk recovers the exact image bytes, including costume, colour and craft fitting. Plotting the PCM alone does not recover the entire artwork.

- Trench audio follows and retraces that edition's open centreline, preserving relative geometry and normalizing its position and scale.
- Resident audio follows its garment clipping polygon and actual placed-layer centres. This is a **composition route**, not a portrait silhouette or a recognisable rendering of the face.
- The entire WAV, descriptor, artwork and PCM have SHA-256 bindings. Identity includes chain, collection, token, design ID, counterpart collection/token/design, catalogue revision, artwork version and state.
- Token ID and design ID are separate. A shuffled reveal can assign any valid trench and resident designs to a pair. The exporter requires reciprocal pair bindings.
- An external trusted manifest is mandatory for verification. A file's self-declared identity is not proof of ownership or chain registration.

## Verified coverage

See `sweep-results.json`: 8,000 exact SVG recoveries, 8,000 independent Python reader matches and 32,000 rejected wrong-token/corrupted-file checks. The sweep uses a bijection for resident assignments and synthetic token IDs distinct from design IDs.

There are 4,000 distinct artwork hashes and carrier files in each cabinet. Trenches have 4,000 distinct PCM traces. Residents have **75 distinct PCM traces**, because different artworks share layout geometry. This is reported explicitly: every full artwork is preserved, but there are not 4,000 perceptually unique resident sounds. Distinctive portrait contours or trait-based musical composition remain an artistic milestone.

Peak magnitude is 24,000, below PCM16 clipping. These numerical checks do not certify listening quality, browser marketplace support or physical oscilloscope fidelity.

## Frozen source

The adapter targets `5e7786c2963a2a6c3cd83631befdf3252110e7a8`, trench catalogue 3 and resident `gen0-v2`. `catalogue-source.json` pins the catalogue modules by SHA-256. Imports fail on source drift. A new catalogue needs a deliberate revision and fresh full sweep. State values above birth (`0`) fail rather than pretending later game history is implemented.

## Run

No added npm dependencies. Node 22+ and Python 3 are required.

```sh
node --test nft/carrier-v1/test.mjs nft/carrier-v1/export.test.mjs
node nft/carrier-v1/sweep.mjs nft/carrier-v1/sweep-results.json
node nft/carrier-v1/export.mjs pair-bindings.json /new/output/directory https://your-host.example/carriers/
```

`example-pair.json` provides a synthetic local example; its addresses are placeholders, not deployed collections.

`pair-bindings.json` is an array `[trenchBinding, residentBinding]`. Each binding contains the identity fields described above; addresses are nonzero lowercase EVM addresses and chain/token/state values are canonical decimal strings. Use confirmed reveal/custody data as the source in a production integration. The exporter does not query the chain or attest the supplied pair.

Outputs per side: WAV, SVG, trusted-manifest candidate and NFT metadata with `animation_url` and `properties.strata0xCarrier`. The URL identifies where the operator will publish the WAV; exporting does not upload it. Metadata is generated separately, with no edits to the frozen catalogue or current mint's tokenURI. Verify actual marketplace WAV playback before publishing metadata. Render recovered SVGs as untrusted image content, not active inline markup.

## Storage and rollout boundary

The uncompressed full sweep is about 1.94 GB: average trench file 202,862 bytes; average resident file 282,521 bytes. Much of each file is repeated PCM. This portable format is **not a claim that these files fit economically onchain**. Shared tables/recipes, lossless compression and a small onchain manifest are a separate costed integration. Rebuilding a hosted file only from a hash is impossible.

Next release gates: approve resident sonic/artistic expression, register the trusted carrier bindings with the mint/reveal flow, expose public retrieval and current ownership verification, test representative public-chain transfers and independent readers, then add versioned evolution. Existing archive and signature formats remain unchanged.
