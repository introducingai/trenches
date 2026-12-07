# Strata · Onchain motion research

The question is whether a token can identify its entire work onchain and how much that guarantee costs. A reader with access to chain state should recover the expected frames and timing without a media URL, pinning provider, studio server, external font or secret dictionary. The corpus here is three original, unminted, silent 32 × 24 animations lasting 1.5 seconds each. Results apply to this workload.

## Verify the post-quantum release specimen

From the extracted kit, run `node attestation/verify.mjs` with Node 24.22.3 or later with ML-DSA support. The command checks a research signature, recomputes the digests of the named artifacts, and reports mismatches. The public fixture key identifies this experiment. The authority to issue a Trenches print belongs to a separate press policy. The signed scope, claim requirements and future key policy are described in [the cryptography guidelines](cryptography.md).

## What is open

The fixed S1 language now has a byte minimum on these clips. You can reproduce it independently. The public research frontier compares two exact measurements: encoded asset bytes and the number of command dispatches required to decode them. A tradeoff improves on earlier results when it offers fewer bytes at a given dispatch count, or fewer dispatches at a given size. Command count is a proxy. Full EVM runtime and measured gas on a named fork are recorded separately.

The format lab asks a broader question. Change a decoding rule, generate its specialized reader and charge every byte of that reader against the score. Search candidates on the training set; evaluate the selected rule on an additional work excluded from selection. The release includes a fourth, differently shaped clip, both full archives, a conventional gzip comparison, and a separately written Python checker. This is a local search over documented prediction and coding techniques. A previously unknown codec or a general advantage for natural video would require broader evidence.

## Use your own compute

With Node 24+, contribute a bounded amount of compute to search for your own predictor. From the extracted kit:

```sh
node lab/contribute-compute.mjs --seconds 30 --seed studio-1 --state ./strata-work.json
```

Run the same command to resume. Machines using the same seed can pass distinct `--shard 0/4` through `--shard 3/4` values and separate state files to divide sample indices. The default mode searches and verifies locally. Explicitly add `--publish NAME` to offer a qualifying result to the public desk under a self-declared name. The live work, local baseline and separate verification tools are available below.

```sh
node compute/contribute.mjs work
node compute/independent-solver.mjs --window 32768 --output candidate.json
node compute/contribute.mjs verify --input candidate.json
node compute/contribute.mjs check --input candidate.json
python3 compute/check-minimum.py candidate.json
node lab/lab-run.mjs science/round-one.mjs ./lab-results
```

The verifier checks every RGBA pixel, frame count, resolution and playback timing before issuing a receipt. For the public two-objective leaderboard, use the form or the explicit publication command below with your improved packet and a name you wish to display. Contributor labels are self-declared. The work endpoint and checker are open without a token or wallet. Started work runs on your device. This pilot pays no rewards.

```sh
node compute/contribute.mjs pareto --input candidate.json --name MyStudio
```

### One minute on a Kyun VM with Docker

Run this in the VM shell. It downloads and checks the published kit and keeps a checkpoint under your user directory. The Docker worker runs offline.

```sh
mkdir -p "$HOME/strata-motion" && cd "$HOME/strata-motion" && curl -fsSLO https://strataproof.z3c4.chatgpt.site/downloads/strataproof-round-1.tar.gz && curl -fsS https://strataproof.z3c4.chatgpt.site/proof/round-1/kit.sha256 | sha256sum -c - && tar -xzf strataproof-round-1.tar.gz && docker run --rm --cpus=1 --memory=384m --network none --user "$(id -u):$(id -g)" -v "$PWD:/work" -w /work/strataproof-round-1 node:24-alpine node lab/contribute-compute.mjs --seconds 60 --seed kyun-1 --state /work/search.json
```

## Rerun the EVM measurements

`evm/README.md` documents deployment and comparison. The included deployment images can reconstruct the work in a fresh local EVM even without recompiling the reader or consulting the fixture generator. The independent Python floor checker and media decoder are offline. A stock browser still needs a renderer or adapter to present the frames. Inspect the token-reader experiment under `adapter/` for the collection's opt-in binding. Those sample token IDs and contracts exist only in a disposable local chain.

For standard lossless files, install Pillow with animated PNG and WebP support. `python3 bench/conventional.py bench/work-fixtures.json bench/conventional.json` re-encodes the three complete files and checks all decoded pixels and frame durations. These figures price media files with an external standard decoder. The measured EVM figures include deployed decoder bytes. Neither comparison is a quote of public chain fees.

## Propose and test a decoder rule

A public, bounded predictor language lets you submit your own expression combining nearby pixels and earlier frames. The server interprets the tokens against fixed inputs and verifies recovery with an independently implemented reader. The training and public fourth-clip totals include the complete portable interpreter and expression. A submitted predictor must reduce training bytes while preserving or improving the fourth clip before it can be published. These are portable archive scores; this track does not measure EVM gas.

```sh
node lab/predictor-cli.mjs check lab/predictor-example.json
```

The request envelopes and HTTP paths are published at `/proof/round-1/predictors.json`; the live results are at `/api/proof/round-1/predictors`. The local example uses a neighboring pixel in the first frame, then the previous frame for subsequent pixels.

## What changed in the onchain reader

On the identical 2,356 media bytes a separately implemented reader writes colors directly while decompressing, eliminating an intermediate index buffer. For these three reader deployments the complete runtime fell from 9,232 to 7,156 bytes. Deployment fell from 2,149,392 to 1,701,076 gas and the full-read benchmark from 7,052,343 to 1,040,925 gas. The 2,382-byte alternative uses 1,676 fewer gas units with the same fused reader. Bytecode, receipt summaries and frame checks are in `evm/fused/`. The token companion was separately tested with the reference-reader deployment, and its costs are reported independently.

## Where a new standard could emerge

**Asset format.** Publish a versioned specification of the headers, decoder, objects and cost limits. Identify a work by its collection, token ID, immutable reader and recoverable bytes. Publish the digest of the decoded output and name every dependency. A shared decoder can help large collections, but a benchmark must report its stand-alone cost, the amortized cost at a stated collection size and the worst-case read cost.

**Open research.** A format proposal may introduce an operation or an entirely different representation. Submit its public inputs, complete reader source, reference outputs, baseline, failure cases and why the change matters at the Strata problem desk. New decoder source is reviewed offline before it can become an eligible public checker. Experiments should include deliberately different workloads: noisy camera footage, audio, seek-heavy reads, poorly compressible data and demanding hooks, as appropriate. A published holdout is reproducible evidence; future rounds need fresh inputs announced under a commitment before selection. An independent reader and compatibility with existing assets precede adoption.

**Fungible assets.** ERC-20 defines balance, transfer and allowance behavior. It offers a separate research direction. A candidate round could lower the cost of settling an agent contest's batch payouts. Start with the same funded pool and recipient entitlements; measure total settlement and worst-case redemption gas, and verify conservation of supply, exact entitlements and at-most-once claims under any claim order. Include the cost of publishing everything a recipient needs to claim. The animation benchmark makes no change to ERC-20 transfers.

**Value to Trenches.** An artist or integrator can finance a fixed research target. A future sponsored round could pay for independently reproduced gains, split credit between discovery and verification, and use governance to select the next target. Cheaper releases and long-lived playable media can benefit Trenches editions directly. External projects can adopt the same format. Token demand or protocol revenue depends on a service those projects elect to pay for. A clock cycle, an encoding submission and a standard revision are three different events.

Primary references: ERC-721, ERC-20, EIP-170, DEAFBEEF’s *Chronophotograph* reconstruction instructions, and the IPFS documentation on pinning and persistence. See the linked reading on the research page.
