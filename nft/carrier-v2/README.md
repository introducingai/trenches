# Strata 0x Carrier v2 — trait scores and discovery

This candidate adds trait-derived resident audio, compressed delivery, a read-only mint handoff, and verified-file playback in the Strata portfolio. It does not change deployed contracts, claim onchain carrier registration or enable a sale.

## Sound and reconstruction

Trenches keep the v1 centreline-and-return trace. Residents now perform twelve short notes determined by the actual artwork attributes: role, working habit, anatomy, face, clothing, headwear, instrument, school, atmosphere and craft fitting when present. SHA-256 maps each named trait/value to an integer oscillator's pitch, harmonic, amplitude and pan. This is explicit trait sonification, **not a claim that plotting those samples draws the portrait**. Token ID is not an input to the sound score. Changing a token's assignment changes its binding; changing artwork traits changes its score.

The full original SVG remains inside the WAV for exact reconstruction. Profile 1 files and decoding remain supported. Profile 2 has a distinct identifier and an independent Python implementation that reconstructs the resident score sample-for-sample. The catalogue remains pinned to revision `5e7786c` with module hashes and birth-state-only support.

The full sweep checks all 8,000 files, independent reader agreement, resident score replay, gzip restoration and 32,000 corrupted-file/wrong-token rejections. Results in `sweep-results.json` show 4,000 distinct PCM outputs in each cabinet. This measures digital uniqueness; artistic recognisability and listening quality still need human review. No autoplay is used in the player; initial volume is 20%.

## Smaller delivery

The standard WAV is wrapped in lossless gzip for storage. The manifest pins compressed SHA-256/length and decoded SHA-256/length. Decompression has a strict output bound and the server verifies the complete carrier before serving it as `audio/wav`.

Measured full-cabinet bytes:

| Cabinet | Raw WAV bytes | Gzip bytes |
| --- | ---: | ---: |
| Trenches | 811,446,166 | 19,853,287 |
| Residents | 1,131,985,908 | 391,297,717 |
| Total | 1,943,432,074 | 411,151,004 |

Approximately 78.8% smaller overall. This is transport/storage compression, not an onchain gas estimate. The files still need a durable host or a separately implemented onchain reconstruction scheme.

## Mint handoff

`mint-bindings.mjs` reads the existing mint's `trenchDesign`, `residentDesign`, `resident`, `catalogue`, and `ownerOf`, plus the catalogue PNG digests. All reads are at a specified block, with chain and three runtime-code pins and a final canonicality check. It performs 13 RPC reads per pair, no transactions. It is an explicit operator command, not a portfolio/background job.

The operator must supply an approved PNG-to-SVG correspondence for each design. A bare design ID is insufficient: the mint's older engineering portrait must never silently acquire the newer Gen 0 artwork's carrier. The command fails if the mapping is absent or disagrees. There is no approved production mapping supplied by this change.

```sh
CARRIER_RPC_URL=... node nft/carrier-v2/mint-bindings.mjs reviewed-pins.json 81 > pair-bindings.json
node nft/carrier-v2/export.mjs pair-bindings.json /new/carrier-directory https://your-field-host.example
```

Reviewed pins contain lowercase `mint`, `resident`, `catalogue` addresses, `mintCodeHash`, `residentCodeHash`, `catalogueCodeHash`, `blockHash`, decimal-string `chainId`, and `approvedArt` entries keyed `trench:DESIGN` / `resident:DESIGN`. Each artwork approval contains `pngSha256` (0x-prefixed) and `svgSha256` (unprefixed). Pins must come from the actual reviewed deployment, not from the endpoint being trusted.

Export accepts one reciprocal pair or an array of pairs (maximum 4,000), writes content-addressed `.wav.gz` files and companion metadata, and writes `index.json` last. No existing output directory is overwritten. Metadata includes `animation_url` and the complete carrier manifest. **It does not replace the current mint contract's tokenURI.** An immutable/authorized metadata integration requires a separately reviewed contract revision. The mint handoff is ready to derive/export the real assigned designs once approved artwork mappings exist.

## Field and portfolio discovery

Set `STRATA_CARRIER_DIRECTORY` to a reviewed export directory in the Field container. Leave it unset to keep discovery explicitly unconfigured. On the VM the persistent `/data` volume is suitable; copy an export under `/data/carriers/RELEASE`, set the variable in the service environment, and restart after normal release verification. The registry is loaded lazily and cached until restart; do not edit a release in place.

The GET/HEAD/OPTIONS-only endpoint is `/api/ecosystem/carrier?chainId=…&collection=…&tokenId=…&state=0`. JSON responses distinguish `registered`, `not-registered`, `not-configured`, `invalid` and `unavailable`. An audio request additionally requires `format=wav&sha256=…`; a changed binding returns 409. No RPC calls, signing, wallet credentials or database writes occur in this endpoint.

The portfolio adds carrier controls only to confirmed holdings. It verifies returned chain/collection/token and paired identities, caps downloads, checks the WAV SHA-256 in the browser, then offers playback and download. It cancels pending requests and revokes blob URLs when the wallet/holdings change. The label explicitly says **operator-registered; onchain binding unverified**. Discovery does not change the existing ownership or artwork verification status. Older canaries simply report no carrier registration.

## Validation

```sh
npm --prefix nft run test:carrier
node nft/carrier-v2/sweep.mjs nft/carrier-v2/sweep-results.json
node --test field/server/carrier-http.test.mjs storefront/scripts/verify-carrier.mjs
npm --prefix field run check
npm --prefix field test
npm --prefix field run build
npm --prefix storefront run check
npm --prefix storefront test
npm --prefix storefront run build
```

The CI conformance workflow repeats the full sweep and a Chromium component smoke test on relevant changes. Local browser verification was blocked by a missing Chromium binary and a 403 from its download host; the browser check must pass in CI before release. The local Node, Python, API and integration checks passed. For a local integration rehearsal, use `nft/carrier-v1/example-pair.json`; its chain and addresses are synthetic and must never be published as production ownership evidence.

Remaining launch gates: approved production PNG/SVG mappings, real-deployment read verification, reviewed metadata/onchain commitment integration, durable hosting and independent browser/listening evaluation. This branch changes no production configuration and contains no live registrations.
