# The Trenches by Mr G — Genesis template study

Five unsigned cut-paper proposals. The portable originals are the complete UTF-8 SVG byte streams. Each signed-int16 stereo table feeds the plate’s stepped trace window and WAV. Each manifest commits the SVG, table, WAV, exact edition accounting and the shared generator. Issuing the recipes and shared code onchain, testing that deployed reader, and authorising a mainnet release are future steps.

## Rebuild and check

Extract the ZIP and open a terminal in the folder containing this README. Canonical rebuilds run offline with Python 3.10+ and its standard library. A Python-only reader checks the files independently, including the geometry of every trace window. Node 22+ runs an additional independent reader and 159 negative tests. No browser, font installation, npm installation or wallet is needed.

On Windows PowerShell:

```powershell
py -3 .\check-inventory.py
py -3 .\rebuild.py
py -3 .\qa\check.py .\public .
node .\check-audio.mjs
```

On Linux or macOS:

```sh
python3 check-inventory.py
python3 rebuild.py
python3 qa/check.py public .
node check-audio.mjs
```

The rebuild uses a temporary directory containing only generator source, edition recipes, type assets and historical evidence. It emits 25 files and compares their exact bytes with the release: five SVGs, five XY tables, five WAVs, five input inventories and five manifests. To keep a copy of the regenerated outputs, add `--output rebuilt` to the rebuild command and choose a new directory. Thumbnails are 64 px display derivatives. Their supplied file bytes are checked in the inventory. Display antialiasing can vary across SVG viewers.

## What the byte budgets cover

| Plate | Per-edition input | Including an explicit Resident XY table | Artifact |
| --- | ---: | ---: | --- |
| Trench #3132 / Returned enclosure | 99 B | XY derived | public/trench/plate.svg |
| Trench #0043 / Evaluation comb | 123 B | XY derived | public/comb/plate.svg |
| Console #0744 / Captionist | 6,523 B | 6,523 B | public/console/plate.svg |
| Dr. Graft / Vandal | 2,970 B | 5,018 B | public/graft/plate.svg |
| Avózinha / Billposter | 5,071 B | 7,119 B | public/avozinha/plate.svg |

Both Trench recipes include the edition number, family and fixed-point geometry. They feed one shared parcel renderer. Its output includes the derived trace. Its reference catalogue and extraction utility supply the source trail for each compact geometry. The compact recipe is sufficient to reproduce the **complete** canonical SVG and trace with the shared renderer.

Console stores the approved 2,048-byte trace alongside its cut-paper shapes and label strings. Graft and Avózinha each specify their cut shapes, identifying labels and trace itinerary in a single text recipe. Charging them for an extra explicit XY table gives the conservative Resident totals above. The shared Archivo atlas, colophon and type licence are in `type/`. The two source fonts and optional atlas-generation scripts are included for provenance. The per-plate `inputs.json` lists every runtime renderer component, its exact length and digest. The same typography files are shared by both kinds. Variant shapes, names, route selectors and edition geometry are charged to their edition recipes. Expanded SVG, proof metadata and audio transport have separate sizes.

## Reading the WAV

The left and right channels place the stereo drawing in the 1024-square plate. For signed PCM coordinates L and R, x is 512 + L/48, y is 512 − R/48. There are 512 points per cycle, 48,000 frames per second and 49,152 frames per file. The waveform represents the chosen outlines, gestures and material boundaries. The full colour composition is in the SVG.

**Historical testnet references.** Trench #3132 and Console #0744 use the archived CS04 encoder and the original chamber survey for each design. Their envelope contains chain 46630, the historical contract address for the relevant kind and token ID 1. The mint evidence and source metadata hashes are saved under `evidence/`. The asset commitment identifies the new SVG. Its birth commitment identifies the trace, historical survey and focus. The artist proposes a new image; the recorded testnet token URI retains its original artwork. The archived chamber tones and descriptor watermark are part of the PCM, and produce a slight modulation around the source trajectory.

**Unissued designs.** The second parcel and the two named Field founders have no verified token binding. They use the documented `strata/xy-study/1` transport. It encodes ordinary 16-bit, two-channel PCM with the same scale and timing. A RIFF fmt chunk is followed by an stxy chunk containing ASCII STXY, the 32-byte SHA-256 of the exact SVG, the 32-byte SHA-256 of the XY table and the 2,048 table bytes. The data chunk contains 96 byte-identical repetitions of the table. This is the dry stereo drawing. Its manifest has null blockchain identity fields. The named residents have roster keys and do not have catalogue edition numbers. #0043 is a catalogue Trench study.

The `public/` folder mirrors the portfolio's five release directories. The `Genesis-Production-Standard.md` includes the shared trace-window signal rule. No issuer, steward or mint signature is attached to this study.
