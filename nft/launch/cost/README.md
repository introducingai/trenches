# What it costs to put the two Trenches cabinets on chain

Both candidate releases have 4,000 transferable Trenches and 4,000 associated Residents. This study executed the complete art-upload and registration sequence against the frozen [public mint source](https://github.com/introducingai/trenches/tree/6059ed63b9b9b733633076cccd1c7b285790aa83/nft/launch) in a private, disposable EVM. The contract created every unique media page, registered every design, sealed the catalogue and instantiated the public ERC-721 with the actual catalogue. No public transaction was sent. Production artwork, resolution, rights, price and deployment still require approval.

| Up-front operation | Gen 0 v2 anatomy Residents | Earlier Residents used in the mint fixtures |
| --- | ---: | ---: |
| Original works | 4,000 Trench + 4,000 Resident | 4,000 Trench + 4,000 Resident |
| Source PNGs, bytes | 351,404,442 | 64,182,070 |
| Unique page bytes actually uploaded | 254,108,442 | 64,182,070 |
| Page references / distinct uploaded pages | 27,218 / 21,137 | 8,000 / 8,000 |
| Create catalogue, gas | 988,389 | 988,389 |
| Store Trench pages, gas | 4,485,961,816 | 4,485,961,816 |
| Register Trench designs, gas | 614,514,032 | 614,514,116 |
| Store Resident pages, gas | 53,970,978,206 | 10,541,922,501 |
| Register Resident designs, gas | 2,264,762,274 | 694,007,870 |
| Seal catalogue, gas | 34,556 | 34,556 |
| **Complete catalogue, gas** | **61,337,239,273** | **16,337,429,248** |
| Create the public ERC-721 on this sealed catalogue, gas | 9,446,339 | 9,446,339 |
| **Total preparation, gas** | **61,346,685,612** | **16,346,875,587** |
| **Total preparation transactions** | **29,140** | **16,003** |

The studio incurs preparation before accepting the first reservation. A collector pays a separate reservation transaction. A keeper or collector can pay for draw verification, assignments and pair delivery. The table excludes operational labor, art production, auditing, fee volatility, failed transactions, unsold inventory, and those later draw/mint calls. The per-design CSVs give upload and registration attribution in catalogue order. Pairing two rows by design ID is an accounting choice. The live draw assigns independent design IDs, and a shared media page is charged to its first uploader. Dividing preparation by sales therefore gives a recovery target, not the marginal cost of a mint.

## Which artwork was measured

The Trench ground is the same v3 plan for each ID in both cases, rendered at **192 × 136**. Each Resident is **192 × 192**. The two cases differ in which 4,000 Resident source designs are selected.

- [Gen 0 v2](../../rehearsal/batch/verify-cabinet.mjs) is the cabinet the prior 4,000-by-4,000 SVG study actually validated. Its generator is `anatomyPlate(id, 'gen0-v2')`. All 33 distinct embedded WebP source images decoded successfully in Chromium. The 4,000 resulting PNGs have 4,000 distinct hashes and range from 72,163 to 93,577 bytes. Four visually checked witness renders also matched exact PNG digests. Basic SVG decoding can appear successful even when a renderer substitutes a broken-image marker for embedded WebP. The measured v2 run uses Chromium 149.0.7827.0 for those images.
- [Earlier Resident plates](../art/build.mjs) are the drawings in the two public-mint engineering fixtures. `residentPlate(id)` produced 4,000 distinct PNGs from 10,156 to 12,681 bytes. Inkscape 1.4 rendered these and the common Trench sources. The outputs match all four committed engineering fixture PNGs byte-for-byte.
- Both use ImageMagick 7.1.1-43, 8-bit RGBA PNG and stripped metadata. For this measurement a PNG is the canonical image stored in the identity profile. It is a derivative of the source SVG. Rendering the 1,254 × 1,254 Gen 0 portraits at native size is a different decision. The [four native Chromium PNG examples](./native-anatomy-samples.json) covered 1,419,851–1,600,400 bytes apiece. Every one of them exceeds the frozen contract’s 262,144-byte per-design limit; an edition using those native PNGs would require a revised media design or contract.

## How the execution and network measurements work

The replay follows the operator's exact 16,000-byte split. It keys shared pages by SHA-256, submits each distinct page once and registers both cabinets in ascending design order, Trench first. Local Foundry Anvil 1.7.1 (Prague execution, chain 31337) uses an empty chain, the canonical ERC-6551 registry runtime, and an impersonated disposable account. No wallet key is used. The ten catalogue operations in the two-pair fixture matched the Robinhood testnet reference gas exactly. The network calibration also replayed the 17-call published fixture using the frozen code. Small differences in a different actual deployment can arise through calldata byte values, generated addresses, transaction ordering, rights bytes, time values and fee parameters.

The contract recomputed the image digest for every record from its uploaded bytecode pages. The off-chain process independently recomputed the rolling cabinet commitment and verified it against the sealed catalogue. The final replay also fetched a selection of complete images from each real catalogue, including extremes in byte length, and checked them against the original rendered PNGs. All 8,000 designs fit the profile and all setup transactions succeeded in each run.

The [pinned fee evidence](./network/chain-fee-evidence.json) records Robinhood network responses, block hashes, gas price and the Nitro NodeInterface estimates. ETH cost is execution gas multiplied by that block's execution gas price, plus the applicable data-posting charge. The posting rate changed even within the observation window. Per-category Brotli quality-zero **calldata** byte counts in the summary are inputs for modeling; transaction envelopes and the network's estimator can change the true posting charge. At Robinhood mainnet block **132769595** (December 8, 2026, 03:31:39 UTC), the execution price was **20,002,000 wei/gas**. The network reported a positive data-posting rate. Applying the pinned, padded Nitro quoting method and quality-1 Brotli to the exact operation calldata in modeled transaction envelopes gives:

| Candidate | Execution gas | Modeled posting gas | Estimated preparation fee at that block |
| --- | ---: | ---: | ---: |
| Gen 0 v2 | 61,346,685,612 | 1,282,236,806 | 1.252703706204836 ETH |
| Earlier Resident profile | 16,346,875,587 | 332,302,961 | 0.333616929317096 ETH |
| Two-pair engineering fixture | See fee evidence | See fee evidence | 0.000386810017134 ETH |

Actual signed transaction envelopes and future rates can change the fee. An earlier observation reported a zero posting component; the two observations illustrate why a funding decision should use a fresh quote.

| Evidence | Files |
| --- | --- |
| Gen 0 v2 | [Full summary](./evidence/gen0-summary.json) · [Per-design costs](./evidence/gen0-pair-costs.csv) |
| Earlier engineering profile | [Full summary](./evidence/engineering-summary.json) · [Per-design costs](./evidence/engineering-pair-costs.csv) |
| Source inventory, receipts and calldata journal integrity | [File hashes](./evidence/evidence-hashes.json) |

The summary's `gasTotal` and `transactions` refer to the catalogue. `setup.totalPreparationGas` and `setup.totalPreparationTransactions` include the public mint deployment. The per-ID files exclude both deployments and the seal. The checked-in evidence is small; the artwork and complete calldata journals can be regenerated locally.

## Reproduce

Use Node 24, Python 3 with Playwright, the renderer versions stated above, and Anvil 1.7.1. The public contract uses the project's pinned Solidity compiler and OpenZeppelin dependency. Set `ANVIL_BIN` and `CHROMIUM_BIN` if those binaries are outside the default search paths. The optional `CHROMIUM_BIN` must identify the pinned Chromium build to match the published PNG digests.

```sh
npm ci --prefix nft --ignore-scripts
ART_RUN=/tmp/trenches-catalogue-study
COST=nft/launch/cost
node "$COST/render-catalogue.mjs" "$ART_RUN" 4 engineering
node "$COST/render-catalogue.mjs" "$ART_RUN" 4 anatomy
python3 "$COST/render-anatomy.py" "$ART_RUN" 2 --native-check
node "$COST/measure-catalogue.mjs" "$ART_RUN" fixture
node "$COST/measure-catalogue.mjs" "$ART_RUN" engineering
node "$COST/measure-catalogue.mjs" "$ART_RUN" gen0
python3 "$COST/archive-evidence.py" "$ART_RUN" "$ART_RUN/evidence"
diff -r "$COST/evidence" "$ART_RUN/evidence"
```

To repeat the read-only network sample, run `node nft/launch/cost/network/replay-fee-sample.mjs mainnet . /tmp/strata-fee-replay` from the repository root. Use `testnet` to select that chain, and append a decimal block number to request historical state. Preserving the reported block hash is necessary when comparing quotes.

For the quality-1 posting model, run `node nft/launch/cost/network/replay-poster-corpus.mjs . "$ART_RUN/gen0/transactions.jsonl.gz" nft/launch/cost/network/chain-fee-evidence.json "$ART_RUN/gen0-inclusive.json"`. Substitute the engineering journal for the other full scenario. This calculation runs locally and cross-checks the live sample quotes included in the evidence.
