# Independent S1 substring search

The worker reads the three public indexed-pixel reference clips. It builds a dictionary of exact substrings one length at a time, then finds the lowest-priced path forward from the first pixel through all 12 frames. Each color, literal string, temporal copy or lookback costs its published S1 wire price. A match may cross a frame in its source; its destination must stay inside one frame. The emitted file contains the full header, palette and instruction stream for each clip.

From the kit root, reproduce the in-house entry offline with Node 24:

```sh
node compute/independent-solver.mjs --window 32768 --output entry.json
```

The verifier reproduced all three RGBA frame-stream digests. The complete asset sizes are 531 bytes for Tide Register, 721 for Press Relay and 1,104 for Fault Bloom. Their 2,356-byte sum compares with 2,635 for the twelve-candidate reference search and 5,394 for the starter. The canonical entry digest is `13300f6fc474bced3051574dac8fb458a9ee686b239a700f5907483d74f144bc`.

The window bounds the history in pixels. The same worker at 2,048 delivered 2,708 bytes and at 4,096 delivered 2,513. A 32,768-pixel window covers the complete history of these 9,216-pixel clips. The default search considers every destination length up to 64 permitted symbols. A second matching source at the same length costs the same in this wire format. The wire-byte minimization does not optimize EVM execution gas or price the shared reference decoder. Replicate gas measurements for this entry before comparing its total deployment or reading cost against another encoding.

An independent Python 3 checker decodes the candidate, verifies the pinned RGBA bytes and calculates the fixed-profile floor using a backward shortest path and direct byte-string search:

```sh
python3 compute/check-minimum.py compute/in-house-entry.json
```

It finds the same 531 / 721 / 1,104 bytes. Every legal archive requires its fixed header and at least one palette entry per distinct color. Renaming colors preserves equalities; merging duplicate palette indices preserves every sequence copy already possible. The checker tests all legal token lengths and all valid offsets including overlaps. The result settles this exact S1 size objective. Byte-optimal encodings can still execute differently; optimizations for gas and proposals using different decoder profiles need their own measurements.

## A second objective

Using `--weight 1` charges one additional score unit per S1 decode command before choosing the best path. The resulting independent entry contains 2,382 bytes across the three clips and takes 1,036 commands to decode, saving 26 commands for 26 additional bytes relative to the wire minimum. In each valid candidate, all 36 decoded frames and their timing agree.

```sh
node compute/independent-solver.mjs --weight 1 --output tradeoff.json
python3 compute/check-minimum.py tradeoff.json
```

The entry digest is `0d3438370a32edec336b3624fb4af7b4adc9587a4e1adc9fee2632e7f4d1c9b4`. The Python checker also confirms the global lower bound of 3,418 for the sum of total S1 bytes and S1 dispatch count across these clips. Both the minimum-byte entry and this alternative meet that bound, so neither can be improved in one dimension without worsening the other. Actual gas requires EVM measurement because S1 commands do different amounts of work.
