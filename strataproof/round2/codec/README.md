# SSP1 lossless photograph experiment

The unit of comparison is one complete recoverable packet for a named RGB8 image. The reference images are documented photographic derivatives. Reconstruction preserves the dimensions and every byte of the derivatives' RGB planes. Source-image files, camera metadata, photographic authorship and source resolution have separate meanings. The release covers three public images. No blind generalization test is claimed.

## Contribute compute

From the extracted research kit, run a bounded local search. Use distinct seeds for machines exploring alternative row assignments. The worker starts from the released reference for each photograph, changes reversible row predictors and explores different DEFLATE block-construction parameters. It emits only candidates that an independently written reader has recovered, keeping whichever complete packet is smallest.

```sh
node codec/refine.mjs --trials 256 --seed strata-lab-1 --out ./still-entry
node codec/verify.mjs ./still-entry
python3 codec/verify-independent.py ./still-entry
```

This search uses up to 4,096 candidate evaluations per image and has no external network dependency or automatic submissions. A separate directory per worker preserves its output. With the released Node compressor, the example reduces the three fixed reference packets from 31,839 to 30,635 bytes. A different zlib build may produce different candidate sizes. Exact pixels and the verification rule remain reproducible.

To reproduce the frozen reference search, divide its 432 indexed parameter combinations across workers using `node codec/search.mjs --shard 0/4 --trials 32 --out ./shard-0`. Run the other shard indices in distinct directories. Pass `--start 32` to continue at the next index within that shard. The verifier accepts externally generated SSP1 files named `<id>.ssp`, so other encoders can test arbitrary legal combinations without adopting the supplied search method.

## Read the score

The fixed search selected the smallest full packet per image from its configured grid and raw fallback. Trials use reversible RGB transforms, planar or interleaved residuals, fixed or per-row PNG-style predictors, and zlib levels and strategies. Inapplicable grayscale-only profiles are excluded. The frozen search executed 972 eligible evaluations; different parameter settings can produce identical packets.

For these three photographs the raw RGB pixels occupy 56,448 bytes. Three raw SSP1 packets occupy 56,496 bytes and the frozen search packets occupy 31,839 bytes. The same 3,753-byte portable reader serves all three. Including one copy gives 60,249 bytes and 35,592 bytes respectively. Reader source size is the literal UTF-8 file size. Both browser and Node supply the DEFLATE implementation as part of their runtime. The verifier rejects a changed dimension, pixel digest, invalid header, malformed stream or excessive decoded length.

Full optimized PNG files for the same pixels use 39,197 bytes. Lossless WebP uses 28,794 bytes, smaller than either of the tested compressed SSP1 sets. These controls count complete image files, with conventional decoders supplied by the environment. No comparison here includes the full software stack or claims general codec superiority.

```sh
node --test codec/codec.test.mjs
python3 codec/verify-independent.py
python3 codec/conventional.py
node codec/reference.mjs
```

The Python decoder uses only the standard library and implements color transforms and prediction independently. Rebuilding the conventional controls requires Pillow with lossless WebP support; the exact versions and file hashes are recorded in `conventional.json`. Rebuilding `results.json` emits the reference packet set under `codec/packets/`. The official release remains bound to its distributed bytes.

## Packet specification

All integers in the fixed 16-byte header are unsigned big-endian. Bytes 0–3 are ASCII `SSP1`. Bytes 4–5 give width and 6–7 give height. Bytes 8–11 give storage mode, color transform, predictor and layout respectively. Bytes 12–15 give the exact body length. Each dimension is 1–4,096 and the pixel count is at most 1,048,576.

Mode 0 stores row-major `R G B` bytes and requires all three profile fields to be zero. Mode 1 stores one RFC 1950 zlib stream containing RFC 1951 DEFLATE data. The residuals decode into the original dimensions and RGB order. If the predictor is 5 the decompressed stream starts with one selector byte per row. Each selector is in 0–4. The output then has one residual per sample.

The transform converts RGB to three channels, or to one when all three components are identical. Values wrap modulo 256.

| ID | Stored channels |
| --- | --- |
| 0 | R, G, B |
| 1 | G, R−G, B−G |
| 2 | Y, Co, Cg. Compute Co = (R−B) mod 256, T = (B + floor(Co/2)) mod 256, Cg = (G−T) mod 256, Y = (T + floor(Cg/2)) mod 256. |
| 3 | R for grayscale images with R=G=B |

For each transformed channel let A, B and C be its previously reconstructed left, upper and upper-left samples, using zero at boundaries. Predictors 0–4 are zero, A, B, floor((A+B)/2), and Paeth respectively. Paeth chooses the value among A, B, C nearest to A+B−C, resolving ties in that order. A stored residual is the sample minus the prediction modulo 256. Layout 0 interleaves channels in row-major pixel order; layout 1 concatenates complete channel planes, each row-major. Apply prediction logically within each channel in both layouts. The fixed search estimates the adaptive row selector by minimizing the sum of the absolute signed residuals. Other encoders may select any valid row predictor sequence.
