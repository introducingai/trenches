# Part Sheets 4–5 — Eight Contour Garments (Single-Sheet Cloth) for T-008

Reference source sheets for `genesis/residents/rig/trace.py`, matching the shared Resident body rig (`origin/genesis/resident-rig:genesis/residents/rig/rig.json`), founders-sheet cut-paper style (`origin/genesis/palette-v2-targets:genesis/archive/targets/palette-v2/founders-pfp-2x2.png`), and the `sheet3/` archive layout.

## Files

| File | Description | Format / Verification |
| --- | --- | --- |
| `sheet4-contour-garments-2x2.png` | 4 Contour garments (`wrap robe`, `cowl robe`, `split robe`, `folded cape`) reframed to `rig.json` garment zone (`y = 180.2..256`) | `1024×1024` indexed PNG (`mode P`), exact 5 role inks only, 0 off-palette px, 0 signal px |
| `sheet4-contour-garments-2x2.raw.jpg` | Untouched raw Nano Banana output for Sheet 4 | `1024×1024` JPEG |
| `sheet4-contour-garments-2x2.prompt.txt` | Verbatim prompt for Sheet 4 | Plain text |
| `sheet5-contour-garments-2x2.png` | 4 Contour garments (`poncho`, `tabard`, `stole drape`, `bias robe`) reframed to `rig.json` garment zone (`y = 180.2..256`) | `1024×1024` indexed PNG (`mode P`), exact 5 role inks only, 0 off-palette px, 0 signal px |
| `sheet5-contour-garments-2x2.raw.jpg` | Untouched raw Nano Banana output for Sheet 5 | `1024×1024` JPEG |
| `sheet5-contour-garments-2x2.prompt.txt` | Verbatim prompt for Sheet 5 | Plain text |

## Role-Ink Mapping

All eight garments use strictly the five clothing role inks (a subset of Palette v2, with zero signal red `#F24723` and zero unused body inks):

| Ink | Hex | Role |
| --- | --- | --- |
| `terracotta` | `#BE4E29` | Main cloth body (`$body`) |
| `rust` | `#933621` | Folded trim and edge bands (`$trim`) |
| `mustard` | `#CC893B` | Inner cloth layer (`$inner`) |
| `ink` | `#231A23` | Fold seams and dark tucks |
| `bone` | `#F3E7D2` | Empty neck gap and ground (drop as background in `trace.py`) |

## Panel Map — Sheet 4 (`sheet4-contour-garments-2x2.png`)

| Panel | Part Name | Lineage | Crop Box (px) | Notes for `trace.py` |
| --- | --- | --- | --- | --- |
| 1 (top-left) | `wrap robe` | `Contour` | `0,0,510,510` | Diagonal crossover wrap; terracotta outer halves, broad rust folded lapels, mustard V-inner peek, crisp ink fold seams; empty bone neck opening centered on `x=128`; `minY=180.2` |
| 2 (top-right) | `cowl robe` | `Contour` | `514,0,1024,510` | Draped horizontal cowl swags strictly below collar line (`minY=180.2`); layered terracotta/rust swags over wide mustard chest panel |
| 3 (bottom-left) | `split robe` | `Contour` | `0,514,510,1024` | Symmetrical center-split front; terracotta left/right halves bordered by vertical rust bands over centered mustard inner panel; `minY=180.2` |
| 4 (bottom-right) | `folded cape` | `Contour` | `514,514,1024,1024` | Single-sheet origami-folded cape over both shoulders; angled terracotta/rust shoulder layers, deep ink tuck seams, mustard lining triangle at neck opening; `minY=180.2` |

## Panel Map — Sheet 5 (`sheet5-contour-garments-2x2.png`)

| Panel | Part Name | Lineage | Crop Box (px) | Notes for `trace.py` |
| --- | --- | --- | --- | --- |
| 1 (top-left) | `poncho` | `Contour` | `0,0,510,510` | Continuous geometric single-sheet poncho with centered V-chevron terracotta drape, parallel rust chevron trim bands, mustard neck slit lining; `minY=180.2` |
| 2 (top-right) | `tabard` | `Contour` | `514,0,1024,510` | Ceremonial vertical terracotta front apron bordered by rust strips over wide mustard inner shoulder/sleeve sheet extending to full panel width; `minY=180.7` |
| 3 (bottom-left) | `stole drape` | `Contour` | `0,514,510,1024` | Symmetrical flat rust stole panels crossing cleanly over terracotta base cloth and mustard inner layer; `minY=180.2` |
| 4 (bottom-right) | `bias robe` | `Contour` | `514,514,1024,1024` | Intentionally asymmetric diagonal bias-cut cloth robe sweeping upper-left to lower-right with rust bias pleats and right-shoulder mustard inner layer; `minY=180.2` |

## Notes for `trace.py`
- **Grid & dividers:** Each PNG is `1024×1024` with four `510×510` panels separated by a 4 px `#231A23` divider cross at `x = 510..513` and `y = 510..513` (no outer border). Use the exact `Crop Box (px)` bounds above to avoid capturing the divider lines.
- **Rig alignment & reframing:** The raw Nano Banana generations (`*.raw.jpg`) placed the garment shoulder line slightly high (`y ≈ 123..139` on the 256 grid). To match `rig.json` (`zones.garment.minY = 168`, `collarSocket.y = 180`, `neckSocket.y = 186`), each panel in the palette-snapped PNGs was shifted downward (`1.08×` scale on Sheet 4, `1.10–1.12×` on Sheet 5) so the garment top sits cleanly at `y = 180.2..180.7` on the 256 grid and spans to the bottom edge (`y = 256`). No further vertical alignment should be needed, though `trace.py` can snap to `y = 180..256` directly.
- **Contour discipline:** All eight silhouettes read as folded/wrapped single-sheet cloth with zero buttons, buckles, rivets, straps, or clasps.
- **Role-ink swapping:** Because only the five role inks are present (`bone` = background), `trace.py` can map `#BE4E29 -> $body`, `#933621 -> $trim`, `#CC893B -> $inner`, and keep `#231A23` fixed for seams across all 12 Trench-bed colourways.
