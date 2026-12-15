# Part Sheets 8–10 — Collars & Garment Overlays for T-010

Reference source sheets for `genesis/residents/rig/trace.py`, matching the shared Resident body rig (`genesis/residents/rig/rig.json`), founders-sheet cut-paper style (`genesis/archive/targets/palette-v2/founders-pfp-2x2.png`), and the `sheet3/` + `sheet4-5/` archive layout.

> **Status (partial delivery):** Sheets 9 and 10 (all 10 overlays — 5 Contour + 5 Assembly) are complete, palette-snapped, and verified below. **Sheet 8** (6 collars × 2 neck widths, 3×4 grid) is pending `gemini-nano-banana-3` quota reset (~13h21m) and will be added to this folder as `sheet8-collars-3x4.{png,raw.jpg,prompt.txt}`.

## Files

| File | Description | Format / Verification |
| --- | --- | --- |
| `sheet9-contour-overlays-2x3.png` | 5 Contour overlays (`sash`, `rope belt`, `cord wrap`, `shoulder drape`, `pinned panel`) on a flat `sand #CCB8A0` stand-in torso (panel 6 empty bone) | `1248×832` indexed PNG (`mode P`), exact 6 Palette v2 inks only (5 role inks + `sand` stand-in), `0` off-palette px, `0` signal px |
| `sheet9-contour-overlays-2x3.raw.jpg` | Untouched raw Nano Banana output for Sheet 9 | `1248×832` JPEG |
| `sheet9-contour-overlays-2x3.prompt.txt` | Verbatim Nano Banana prompt for Sheet 9 | Plain text |
| `sheet10-assembly-overlays-2x3.png` | 5 Assembly overlays (`straps`, `harness`, `bandolier`, `buckle belt`, `rivet yoke`) on a flat `sand #CCB8A0` stand-in torso (panel 6 empty bone) | `1248×832` indexed PNG (`mode P`), exact 6 Palette v2 inks only (5 role inks + `sand` stand-in), `0` off-palette px, `0` signal px |
| `sheet10-assembly-overlays-2x3.raw.jpg` | Untouched raw Nano Banana output for Sheet 10 | `1248×832` JPEG |
| `sheet10-assembly-overlays-2x3.prompt.txt` | Verbatim Nano Banana prompt for Sheet 10 | Plain text |

## Role-Ink Mapping

All overlays use strictly the clothing role inks (with `sand #CCB8A0` reserved exclusively for the flat stand-in torso so the tracer can drop `sand` and `bone` cleanly, and ZERO signal red `#F24723`):

| Ink | Hex | Role |
| --- | --- | --- |
| `terracotta` | `#BE4E29` | Main body (`$body`) |
| `rust` | `#933621` | Trim, straps, and fold shadows (`$trim`) |
| `mustard` | `#CC893B` | Inner layer, buckles, rivets, and cord highlights (`$inner`) |
| `ink` | `#231A23` | Crisp seams, outlines, and dividers |
| `bone` | `#F3E7D2` | Background ground and gaps (dropped in `trace.py`) |
| `sand` | `#CCB8A0` | Stand-in torso ONLY (dropped in `trace.py`, never used inside any overlay) |

## Panel Map — Sheet 9 (`sheet9-contour-overlays-2x3.png`, `lineage=contour`)

| Panel | Part Name | Tags | Crop Box (px) | Notes for `trace.py` |
| --- | --- | --- | --- | --- |
| 1 (top-left) | `sash` | `layer=overlay lineage=contour` | `6,6,413,413` | Broad diagonal wrapped cloth sash sweeping upper-right shoulder to lower-left waist; terracotta body, rust folded edge trim, mustard inner V-rim, ink fold seams; `0` overlay px in lower-right hand corner (`x=[51..367]/407`, `y=[86..406]/407`) |
| 2 (top-center) | `rope belt` | `layer=overlay lineage=contour` | `419,6,829,413` | Chunky braided cut-paper rope belt across lower chest/waist with flat left-side knot and two hanging tails; alternating terracotta/mustard/rust twist segments with ink dividers; `0` overlay px in lower-right hand corner (`x=[76..330]/410`, `y=[268..406]/407`) |
| 3 (top-right) | `cord wrap` | `layer=overlay lineage=contour` | `835,6,1242,413` | Criss-crossed layered wrapping cloth cords from both shoulders across chest in terracotta, rust, and mustard with ink crossing seams; stops cleanly above lower waist (`x=[62..346]/407`, `y=[91..353]/407`), `0` overlay px in lower-right hand corner |
| 4 (bottom-left) | `shoulder drape` | `layer=overlay lineage=contour` | `6,419,413,826` | Asymmetric folded single-sheet cloth mantle draped over left shoulder, cascading down left/center-left chest with terracotta outer drape, rust border, mustard inner underside; right shoulder and lower-right corner uncovered (`x=[0..333]/407`, `y=[86..406]/407`) |
| 5 (bottom-center) | `pinned panel` | `layer=overlay lineage=contour` | `419,419,829,826` | Centered hanging ceremonial cloth apron panel suspended by two folded upper-corner cloth pin-tabs (no metal rivets); terracotta body, rust vertical side borders, mustard top header band; `0` overlay px in lower-right hand corner (`x=[83..326]/410`, `y=[95..406]/407`) |
| 6 (bottom-right) | *(empty)* | — | `835,419,1242,826` | Pure `#F3E7D2` bone (165,649 px, 0 other inks) |

## Panel Map — Sheet 10 (`sheet10-assembly-overlays-2x3.png`, `lineage=assembly`)

| Panel | Part Name | Tags | Crop Box (px) | Notes for `trace.py` |
| --- | --- | --- | --- | --- |
| 1 (top-left) | `straps` | `layer=overlay lineage=assembly` | `6,6,413,413` | Twin vertical heavy workwear shoulder straps with rectangular mustard frame buckles, terracotta reinforcement tabs, rust webbing, mustard rivet dots, ink seams; neatly inboard (`x=[81..323]/407`, `y=[118..406]/407`), `0` overlay px in lower-right hand corner |
| 2 (top-center) | `harness` | `layer=overlay lineage=assembly` | `419,6,829,413` | Structured X-cross utility chest harness meeting at a central octagonal mustard buckle-plate with rivets; lower-right strap terminates cleanly at a rib anchor (`x=[89..320]/410`, `y=[118..375]/407`), `0` overlay px in lower-right hand corner |
| 3 (top-right) | `bandolier` | `layer=overlay lineage=assembly` | `835,6,1242,413` | Diagonal utility bandolier sweeping upper-right shoulder to lower-left waist with 4 chunky rectangular terracotta pouches, rust strap, mustard clasps/rivets, ink dividers (`x=[89..327]/407`, `y=[118..395]/407`); `0` overlay px in lower-right hand corner |
| 4 (bottom-left) | `buckle belt` | `layer=overlay lineage=assembly` | `6,419,413,826` | Wide horizontal utility belt with oversized rectangular mustard center-left buckle frame, rust keeper loops, terracotta strap body, ink belt holes/seams (`x=[80..324]/407`, `y=[241..318]/407`); `0` overlay px in lower-right hand corner |
| 5 (bottom-center) | `rivet yoke` | `layer=overlay lineage=assembly` | `419,419,829,826` | Architectural segmented shoulder yoke plate wrapping both shoulders in upper torso only (`x=[16..393]/410`, `y=[117..265]/407`); terracotta plates, rust lower border, bold mustard rivet studs, ink plate seams; entire lower torso & lower-right hand corner clear |
| 6 (bottom-right) | *(empty)* | — | `835,419,1242,826` | Pure `#F3E7D2` bone (165,649 px, 0 other inks) |

## Notes for `trace.py`
- **Grid & dividers:** Both PNGs are `1248×832` (1:1 with the raw Nano Banana outputs, zero distortion) with crisp 6 px `#231A23` outer borders and inner dividers (`x = 413..418, 829..834`, `y = 413..418`). Use the exact `Crop Box (px)` bounds above so no divider pixels enter the crop.
- **Stand-in torso separation:** Every overlay uses strictly the 4 clothing role inks (`#BE4E29`, `#933621`, `#CC893B`, `#231A23`) with **zero `sand #CCB8A0` pixels inside any overlay** (`sand` is exclusively the flat stand-in torso). Dropping `bone #F3E7D2` and `sand #CCB8A0` isolates every overlay cleanly.
- **Rig placement (`y = 180..256`, `minY >= 168`):** Because the raw panels show full chest-to-waist proportions (shoulders near `y ≈ 86..120 px` in each `407 px` panel) while the bust garment zone in `rig.json` is `y = 180..256` (`x ≈ 12..244`, `zones.garment.minY = 168`), map each traced panel's torso bbox (`torso x, y`) onto the rig garment zone (`x = 12..244`, `y = 180..256`) during import (`import_traced.py --clothing --tags lineage=contour|assembly`). Because `compose.py` draws `overlay` below `head`, `collar`, and `tool`, and every panel keeps the lower-right hand area open, overlays stay clear of `handSocket` (`x=200, y=238`) and above `y >= 168`.
- **Sheet 8 (pending):** Six collars (`band`, `wrap`, `high`, `cowl`, `strip ruff`, `toggle collar`) × 2 neck widths (`slender` `[110..146]` and `broad` `[102..154]`) on plain ink `#231A23` neck stubs will be added once `gemini-nano-banana-3` quota resets.
