# Independent still-photo encoder

The released SSP1 reader accepts a row filter and a standard DEFLATE stream. This alternate encoder re-estimates the cost of each row's residual values using one histogram per color channel. It then draws DEFLATE block boundaries at the channel transitions and tests several block lengths and compressors. The reference RGB and the reader stay identical. The search uses Python's standard library and no network.

From the extracted research directory:

```sh
python3 challenger/search.py --out /tmp/strata-photo-challenger
node codec/verify.mjs /tmp/strata-photo-challenger
```

The frozen result used Python with zlib 1.3.2. Other zlib versions may produce different bytes. The replay verifier accepts any supported packet that exactly restores the declared pixels.

| Photograph | Reference packet | Challenger packet |
| --- | ---: | ---: |
| Channel Islands coast | 10,943 B | 10,702 B |
| Brallier Formation | 11,110 B | 10,050 B |
| Eroded foredune | 9,786 B | 9,360 B |
| **Total** | **31,839 B** | **30,112 B** |

The savings are 1,727 complete packet bytes on these three published derivatives. Both sizes include the 16-byte SSP1 headers and use the same shared reader. The independently measured standard lossless WebP files total 28,794 bytes with an external WebP decoder. This round measures a verifiable improvement within the Strata profile.
