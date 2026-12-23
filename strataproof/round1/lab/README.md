# Decoder profile discovery

This experiment lets compute choose the reader and the encoding together. A finite grammar combines six predictors, three neighbor distances, two residual operations and four packing methods. Removing redundant combinations for the zero predictor leaves 124 candidate profiles. Each candidate generates actual standalone reader source, encodes three training animations and incurs the full archive size. Ties use reader size followed by the ASCII profile key. All 124 readers ran and reproduced the pinned training outputs exactly.

The selected profile predicts each palette index from the same pixel one frame earlier, XORs the prediction with the actual value, and uses compact zero-run packets. A stationary pixel produces a zero. The profile is a measured combination of established techniques. The second-place modular-delta variant has the same training payload size; its emitted reader is nine bytes longer. Claims of a new compression algorithm or a generally optimal format would require different evidence.

**Exact reconstruction.** A clip contains its identifier, dimensions, frame count, uniform frame rate, RGB palette, payload length and encoded indices. Pixels are emitted in frame-major, row-major order as RGBA8888 with opaque alpha. The standalone SLB1 envelope starts with its four-byte magic, four descriptor bytes (predictor ID, stride, arithmetic ID, packer ID), and a 32-bit big-endian reader length. UTF-8 reader code follows. The payload starts with the number of clips and holds the clip records in order. One archive pays for its reader once. JavaScript, its standard primitives and the SLB1 bootstrap convention are assumed. Each holdout total includes its own copy of the reader. The EVM profile has a different cost model.

The 6,479-byte training archive includes a 2,502-byte reader; the independently authored holdout totals 3,841 bytes. The literal comparison already uses bit-packed palette pixels. Its totals are 12,552 and 4,603 bytes respectively. A conventional gzip transport of the whole literal archive measures 3,023 and 2,266 bytes, relying on an external inflater; it is an important future comparison when its decoder cost is included. No gas measurements have been made for these experimental readers.

## Reproduce

From this directory, with the pinned corpus source in `../science/round-one.mjs`:

```sh
node lab-run.mjs ../science/round-one.mjs ./replay
python3 verify_lab.py ./replay
```

Override the first path for other corpus locations. The two archive files contain the actual emitted readers and packets. The Python verifier decodes them with its own implementation, ignores the executable text and verifies whole-bundle size, hashes, timing and exact output. It independently regenerates the holdout image sequence. The JavaScript replay runs only reader code produced from the checked-in grammar. It never evaluates reader source received from an outside submitter.

The runner selects on the three public training clips before it constructs the fourth clip. The fourth is public after release, so future format claims need newly committed, independently revealed evaluation footage. A longer next round would use fixed read-gas caps, real storage and deployment costs, and mixed material including new motion, noise, and longer clips. Growing the format requires more than tuning the benchmark.
