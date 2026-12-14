# Part Sheets 6, 7 & 7b — Eleven Assembly Garments & One Contour Wrap (T-009)

Reference source sheets for `genesis/residents/rig/trace.py`, matching the shared Resident body rig (`genesis/residents/rig/rig.json`), the approved Sheet 4–5 Contour garments framing (`genesis/archive/targets/part-sheets/sheet4-5/`), and the locked Palette v2 cut-paper style (`genesis/archive/targets/palette-v2/founders-pfp-2x2.png`).

All twelve garments were fit-checked directly under the real traced slender-neck (`dome.svg`) and broad-neck (`anvil.svg`) heads: every collar sits at `y = 176.2..180.7` on the 256-unit rig grid (`>= zones.garment.minY = 168`) with a compact centered neck opening (`x ≈ 99..156`) showing zero bone gap beside a slender neck.

## Files

| File | Description | Format / Verification |
| --- | --- | --- |
| `sheet6-assembly-garments-2x2.png` | 4 Assembly garments (`high coat`, `strap coat`, `riveted vest`, `buckled cloak`), zero reframing (`minY = 176.2..178.2`) | `1024×1024` indexed PNG (`mode P`), exact 5 role inks only, `0` off-palette px, `0` signal px |
| `sheet6-assembly-garments-2x2.raw.jpg` | Untouched raw Nano Banana output for Sheet 6 | `1024×1024` JPEG (`0` nearest-to-signal px) |
| `sheet6-assembly-garments-2x2.prompt.txt` | Verbatim prompt for Sheet 6 | Plain text |
| `sheet7-assembly-garments-2x2.png` | 4 Assembly garments (`patched jacket`, `plate coat`, `bandolier coat`, `toggle duster`), 1:1 vertical shift (`+35..46 px` down to `minY = 179.7..180.7`, no scaling) | `1024×1024` indexed PNG (`mode P`), exact 5 role inks only, `0` off-palette px, `0` signal px |
| `sheet7-assembly-garments-2x2.raw.jpg` | Untouched raw Nano Banana output for Sheet 7 | `1024×1024` JPEG (`0` nearest-to-signal px) |
| `sheet7-assembly-garments-2x2.prompt.txt` | Verbatim prompt for Sheet 7 | Plain text |
| `sheet7b-trait-pass-garments-2x2.png` | 3 Assembly + 1 Contour garment (`windbreaker`, `oversized jersey`, `white suit`, `sarong wrap`), zero reframing (`minY = 176.7..179.7`) | `1024×1024` indexed PNG (`mode P`), exact 5 role inks only, `0` off-palette px, `0` signal px |
| `sheet7b-trait-pass-garments-2x2.raw.jpg` | Untouched raw Nano Banana output for Sheet 7b | `1024×1024` JPEG (`0` nearest-to-signal px) |
| `sheet7b-trait-pass-garments-2x2.prompt.txt` | Verbatim prompt for Sheet 7b | Plain text |

## Role-Ink Mapping

All twelve garments use strictly the five clothing role inks (a subset of Palette v2, with zero signal red `#F24723` and zero unused body inks):

| Ink | Hex | Role |
| --- | --- | --- |
| `terracotta` | `#BE4E29` | Main garment body (`$body`) |
| `rust` | `#933621` | Trim, lapels, straps, panels, stripes (`$trim`) |
| `mustard` | `#CC893B` | Inner layer, buckles, rivets, toggles, colour-blocks (`$inner`) |
| `ink` | `#231A23` | Bold seams, stitches, zippers, dark openings |
| `bone` | `#F3E7D2` | Ground and empty centered neck opening (drop as background in `trace.py`) |

## Panel Map — Sheet 6 (`sheet6-assembly-garments-2x2.png`)

| Panel | Part Name | Layer | Lineage / Tags | Crop Box (px) | Rig Bounds (256-grid) & Notes for `trace.py` |
| --- | --- | --- | --- | --- | --- |
| 1 (top-left) | `high coat` | `garment` | `lineage=assembly` | `0,0,510,510` | `minY=176.7`, `maxY=256.0`, `x=[13.6..242.4]`, `neck_gap@y184=[102.4..153.1]`. Panelled utility coat with rust lapels, mustard rivets & inner layer, bold ink seams. Zero reframing. |
| 2 (top-right) | `strap coat` | `garment` | `lineage=assembly` | `514,0,1024,510` | `minY=176.2`, `maxY=256.0`, `x=[12.0..243.5]`, `neck_gap@y184=[101.4..153.6]`. Built shoulder coat with twin vertical rust harness straps and chunky mustard buckles. Zero reframing. |
| 3 (bottom-left) | `riveted vest` | `garment` | `lineage=assembly` | `0,514,510,1024` | `minY=178.2`, `maxY=256.0`, `x=[12.5..244.0]`, `neck_gap@y184=[102.4..153.6]`. Sleeveless terracotta vest with rust riveted shoulder yokes & front strips over broad mustard sleeves. Zero reframing. |
| 4 (bottom-right) | `buckled cloak` | `garment` | `lineage=assembly` | `514,514,1024,1024` | `minY=176.7`, `maxY=256.0`, `x=[10.5..244.5]`, `neck_gap@y184=[98.9..156.1]`. Founder Vozinha's built cloak: rigid geometric panelled shoulders with twin horizontal buckled chest straps and rivets (not a drape). Zero reframing. |

## Panel Map — Sheet 7 (`sheet7-assembly-garments-2x2.png`)

| Panel | Part Name | Layer | Lineage / Tags | Crop Box (px) | Rig Bounds (256-grid) & Notes for `trace.py` |
| --- | --- | --- | --- | --- | --- |
| 1 (top-left) | `patched jacket` | `garment` | `lineage=assembly` | `0,0,510,510` | `minY=180.7`, `maxY=256.0`, `x=[15.6..240.9]`, `neck_gap@y184=[101.9..154.1]`. Makeshift jacket of mismatched terracotta/rust/mustard patches with bold ink cross-stitches. Shifted down `+41 px` (1:1, no scaling). |
| 2 (top-right) | `plate coat` | `garment` | `lineage=assembly` | `514,0,1024,510` | `minY=180.7`, `maxY=256.0`, `x=[12.0..244.0]`, `neck_gap@y184=[101.4..153.6]`. Segmented overlapping geometric shoulder plates with square mustard bolts & deep ink seams. Shifted down `+35 px` (1:1, no scaling). |
| 3 (bottom-left) | `bandolier coat` | `garment` | `lineage=assembly` | `0,514,510,1024` | `minY=179.7`, `maxY=256.0`, `x=[17.6..238.4]`, `neck_gap@y184=[102.4..153.6]`. Structured field coat crossed diagonally by wide rust bandolier with mustard loops and clasp buckle. Shifted down `+42 px` (1:1, no scaling). |
| 4 (bottom-right) | `toggle duster` | `garment` | `lineage=assembly` | `514,514,1024,1024` | `minY=179.7`, `maxY=256.0`, `x=[17.6..237.9]`, `neck_gap@y184=[101.9..153.1]`. Structured storm-flap coat with horizontal ink cord loop and chunky mustard barrel toggle at center chest. Shifted down `+46 px` (1:1, no scaling). |

## Panel Map — Sheet 7b (`sheet7b-trait-pass-garments-2x2.png`, 13 Dec trait pass)

| Panel | Part Name | Layer | Lineage / Tags | Crop Box (px) | Rig Bounds (256-grid) & Notes for `trace.py` |
| --- | --- | --- | --- | --- | --- |
| 1 (top-left) | `windbreaker` | `garment` | `lineage=assembly` | `0,0,510,510` | `minY=176.7`, `maxY=256.0`, `x=[15.1..241.4]`, `neck_gap@y184=[102.9..153.1]`. 90s colour-blocked diagonal chevron panels (terracotta/rust/mustard) with bold center ink zipper track; zero logos/text. Zero reframing. |
| 2 (top-right) | `oversized jersey` | `garment` | `lineage=assembly` | `514,0,1024,510` | `minY=178.2`, `maxY=256.0`, `x=[10.5..244.5]`, `neck_gap@y184=[110.4..144.6]`. Boxy street football-style jersey with striped V-neck collar and shoulder stripes; strictly no crest, number, logo, or text. Zero reframing. |
| 3 (bottom-left) | `white suit` | `garment` | `lineage=assembly` | `0,514,510,1024` | `minY=178.7`, `maxY=256.0`, `x=[18.6..238.4]`, `neck_gap@y184=[102.9..152.6]`. Structured tailored suit jacket with wide notched lapels in `$trim` (`rust`) and inner shirt in `$inner` (`mustard`); drawn in role inks (`$body` becomes white/bone in bone-body colourways). Zero reframing. |
| 4 (bottom-right) | `sarong wrap` | `garment` | `lineage=contour` | `514,514,1024,1024` | `minY=179.7`, `maxY=256.0`, `x=[15.1..238.4]`, `neck_gap@y184=[99.4..156.1]`. **Contour lineage** (single-sheet cloth): beach sarong wrapped cleanly over both shoulders and knotted at the right shoulder with short draped tails; zero buttons or buckles. Zero reframing. |

## Notes for `trace.py`
- **Grid & dividers:** All three PNGs are `1024×1024` with four `510×510` panels separated by a 4 px `#231A23` divider cross at `x = 510..513` and `y = 510..513` (no outer border), matching `sheet4-5/`. Use the exact `Crop Box (px)` bounds above.
- **Framing & reframing disclosure:** Sheet 6 and Sheet 7b achieved `minY = 176.2..179.7` directly in the raw Nano Banana images with zero post-generation reframing. Sheet 7's raw v1 collar tips sat at `minY = 157.0..162.5`; because the Nano Banana image generator hit its quota limit (`resource_exhausted`) right after Sheet 6 v3 finished, Sheet 7's four panels were translated downward 1:1 (`+35..46 px`, no scaling) to `minY = 179.7..180.7` in the snapped PNG while archiving the untouched `.raw.jpg` alongside it.
- **Role-ink swapping:** Only the 5 clothing role inks exist in all three PNGs (`#BE4E29 -> $body`, `#933621 -> $trim`, `#CC893B -> $inner`, `#231A23` fixed for seams, `#F3E7D2` dropped as background).
