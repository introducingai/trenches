# Propose a predictor

The SXP1 research endpoint accepts a short declarative program. Use `predictors.json` for the complete vocabulary and scoring rule. `predictor-example.json` is an exact sample entry. The hosted engine interprets the allowed instructions against fixed public inputs, retains bounded arrays, and verifies complete playback with a separately implemented stack decoder. It never runs contributor code. Contributors choose their own local optimization method.

A predictor guesses the palette index of the next pixel. XORing that guess with the true pixel yields its residual. A perfect prediction yields a zero. The fixed packer can represent a run of up to 128 zeros in one byte. On each packet, first-frame and later-frame pixels can therefore favor different predictors. Each opcode itself costs one byte; a complex rule earns its place only if it compresses enough residuals.

The generic SXP1 baseline applies the previous-frame predictor everywhere. The five-instruction public example chooses the left neighbor in frame one and the previous-frame pixel later. It saves six complete training bytes and two bytes on the already-public fourth clip. Every scored archive includes its 3,603-byte portable reader, program, metadata, timing, palette and residuals. These numbers compare SXP1 entries. The specialized SLB1 experiment charges a different reader, and the fixed S1 EVM publication report measures a separate runtime.

## Try a local search

```sh
node predictor-cli.mjs check predictor-example.json ../science/round-one.mjs
node predictor-cli.mjs search my-entry.json ../science/round-one.mjs
node predictor-cli.mjs check my-entry.json ../science/round-one.mjs
```

The sample search evaluates 648 distinct programs against training bytes, freezes its best candidate and checks the fourth clip once. In our run, using the upper neighbor in the first frame saved 30 training bytes and cost one on that fourth clip. Training performance alone would have ranked that program above the published example. Future claims of generalization require independently held-back media after candidate commitments.

Programs use at most 15 tokens and eight stack slots. A reader has exactly the original clip's outputs only when its cadence, dimensions, frame order, RGB palette and pixel indices all match. Solvers can validate their own implementation with the independent stack reader, which consumes strictly bounded code and streams.

## Contribute a bounded workstation or Kyun run

From the kit root:

```sh
node lab/contribute-compute.mjs --seconds 30 --seed studio-1 --state ./strata-work.json
```

The command evaluates deterministic random valid programs using local pixels and the shipped verifier. Run the same command again to resume. The checkpoint includes the next sample position, verified best candidate, receipt and rule identity. Each machine can add `--shard 0/4`, `1/4`, `2/4` or `3/4` with the same seed and its own checkpoint file. These shards sample disjoint generator indices; two indices can still yield identical programs. `--trials N` adds a second stopping bound. Press Ctrl-C to finish and checkpoint the sample in progress.

Default operation uses no network, wallet or API key. To request one public submission at the end of a run, add `--publish "Your name"`. The worker checks the live rules and rankings and sends at most its best independently replayed program. It skips duplicate or dominated scores. The name and candidate appear publicly if the entry is accepted. The two evaluation sets are public; a new external corpus is required for independent generalization claims.
