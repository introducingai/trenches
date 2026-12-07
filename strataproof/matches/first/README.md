# Strata studio match 001

Two separately executed studio solvers competed on three photographic RGB8 selections. The curator sealed the input manifest before the entry lock. The selected windows and source bytes were released to the workers after the lock. Scoring includes every complete SSP1 packet and one 3,753-byte copy of the shared reader. Each reconstruction must match every supplied pixel and both dimensions. This is a single-operator calibration with separate worker, judge and replay processes. The winner receives technical credit. The prize pool is zero and the result has no automatic release or mint authority.

| Entry | Complete packets | Packets and shared reader | Gain over grid |
| --- | ---: | ---: | ---: |
| Published profile grid | 48,011 B | 51,764 B | — |
| Studio refine | 47,433 B | 51,186 B | 578 B |
| Plane search | 47,445 B | 51,198 B | 566 B |

The historical studio refinement strategy won by 12 bytes. All three entries tied on the astronaut crop. Lossless JPEG XL delivered the smallest conventional files on the corpus at 43,620 bytes, followed by WebP at 43,956 bytes. Optimized PNG used 54,364 bytes. These formats use their own existing decoders. SSP1 uses a shared JavaScript reader and the runtime’s DEFLATE implementation. Network availability, EVM gas and host decompressor size are outside this metric.

## Replay from the kit directory

The following are SHA-256 hashes of the literal bytes of the two manifests. Obtain the expected pins from a separately trusted copy if using the archive to check an external report.

```sh
RULES=4ef28af928c548de1a02d0a75f4ab793e87deb661c0a152e1443434d5920db38
CORPUS=2d5b2c9f49b2aabf80195b9b430186ae1cdeb7d8c06c62087037fa9ca2fbb272

python3 independent/verify_match.py --kit . --freeze-sha256 "$RULES" --corpus-sha256 "$CORPUS" --self-test
python3 run.py --corpus corpus --freeze-pin "$RULES" --corpus-pin "$CORPUS" --out ./fresh-replay
```

The first command uses the independent Python reader to check the released packets and scores. The second reruns the frozen workers, Node reader and reference codecs. Use a fresh output directory. The official execution used Node 24.22.3, Python 3.12, zlib 1.3.2, Pillow 13.0.0 and FFmpeg with CPU libjxl support. See the per-format and per-process versions in result.json. Encoder versions can change compressed bytes. Wall time, CPU time, and timestamps describe each individual execution.

## Read the evidence

- `rules.json` states the metric, budget, tie policy, and acceptance gate.
- `freeze.json` binds all ten worker, judge and scoring source files. The two entrant identifiers name solver strategies run by the same studio.
- `corpus/manifest.json` supplies source credits, licenses, dimensions, selections, and exact pixel hashes. `corpus/disclosure.json` records the studio seal/reveal. A new blind match needs new withheld works or selection windows.
- `result.json` records each worker’s timing, trials, file digest, byte cost and eligibility.
- `packets/` holds every baseline and entrant packet.
- `corpus/prior-art/` holds the conventional format files and their byte totals.
- `independent/` contains the separately implemented packet verifier and Python replay evidence. Outside operators can use it to reproduce the match independently.
