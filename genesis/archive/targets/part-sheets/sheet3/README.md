# Part Sheet 3 — Four Open-Edition Bare Heads (`Heart`, `Cowl`, `Spire`, `Hook`) + Clean `Crest` for T-003

Reference source sheets for `genesis/residents/rig/trace.py`, following the Sheet 1 bare-head format (`genesis/archive/targets/part-sheets/sheet1/`, PR #43) and open-edition kin designs (`genesis/archive/targets/palette-v2/open-edition-kin-2x2.png`, PR #44).

## Files

| File | Description | Format / Verification |
| --- | --- | --- |
| `sheet3-open-edition-heads-2x2.png` | 4 bare open-edition heads (`Heart`, `Cowl`, `Spire`, `Hook`) | `1024×1024` indexed PNG, exact Palette v2 body inks only (8 inks), 0 off-palette px, 0 signal px |
| `sheet3-open-edition-heads-2x2.raw.jpg` | Raw composite Nano Banana output (with clean-neck Spire & front-facing Hook) | `1024×1024` JPEG |
| `sheet3-open-edition-heads-2x2.prompt.txt` | Verbatim prompts (base 2×2 + Spire & Hook fixes) | Plain text |
| `sheet3-crest-clean.png` | Clean bare `Crest` head without the Sheet 1 stitched bone brow patch | `1024×1024` indexed PNG, exact Palette v2 body inks only (8 inks), 0 off-palette px, 0 signal px |
| `sheet3-crest-clean.raw.jpg` | Raw Nano Banana output for clean Crest | `1024×1024` JPEG |
| `sheet3-crest-clean.prompt.txt` | Verbatim prompt | Plain text |

## Panel Map (`sheet3-open-edition-heads-2x2.png`)

| Panel | Kin | Crown / Face / Neck | Notes for `trace.py` |
| --- | --- | --- | --- |
| 1 (top-left) | `Heart` | Wide / Flat / Slender | Straight-on front-facing; dark `#231A23` eyes on `#F3E7D2`/`#CCB8A0` face (`--align eyes` auto-detect) |
| 2 (top-right) | `Cowl` | Covered / Beaked / Broad | Built-in mustard/terracotta cowl stays as crown; dark plum face (`--eyes` manual coordinates may help, as on Crest) |
| 3 (bottom-left) | `Spire` | Tall / Beaked / Slender | Side drapes terminate cleanly at the neck-socket cut height; `--align eyes` auto-detect |
| 4 (bottom-right) | `Hook` | Swept / Beaked / Slender | Straight-on symmetric front-facing face with sweeping upper-right plum/bone hook cranium; `--align eyes` auto-detect |

## Notes for `sheet3-crest-clean.png`
- Removes the stitched bone brow patch from Sheet 1 Crest so the patch can live as an optional marking.
- Solid filled plum/mustard crest + navy bare lower face; because eyes sit inside a dark face surround, pass explicit `--eyes` coordinates in `trace.py` if auto-detection skips them.
