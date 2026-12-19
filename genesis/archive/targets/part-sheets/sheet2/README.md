# Part Sheet 2 — Eight Masks (`flat` & `beaked`) for T-002

Reference source sheets for `genesis/residents/rig/trace.py`, aligned to the traced Sheet 1 heads (`genesis/residents/rig/traced/heads/*.svg`, PR #43) and styled to the locked 10-ink Genesis Palette v2 founders sheet (`genesis/archive/targets/palette-v2/founders-pfp-2x2.png`, PR #44).

## Files

| File | Description | Format / Verification |
| --- | --- | --- |
| `sheet2-masks-flat-2x2.png` | 4 flat masks on one neutral flat-faced `sand` head | `1024×1024` indexed PNG, exact Palette v2 body inks only, 0 off-palette px, 0 signal-red px |
| `sheet2-masks-flat-2x2.raw.jpg` | Raw Nano Banana output for flat masks | `1024×1024` JPEG |
| `sheet2-masks-flat-2x2.prompt.txt` | Verbatim generation prompt | Plain text |
| `sheet2-masks-beaked-2x2.png` | 4 beaked masks on one neutral beaked `sand` head | `1024×1024` indexed PNG, exact Palette v2 body inks only, 0 off-palette px, 0 signal-red px |
| `sheet2-masks-beaked-2x2.raw.jpg` | Raw Nano Banana output for beaked masks | `1024×1024` JPEG |
| `sheet2-masks-beaked-2x2.prompt.txt` | Verbatim generation prompt | Plain text |

## Panel Map (both 2×2 sheets)

| Panel | Mask | Class (Flat sheet / Beaked sheet) |
| --- | --- | --- |
| 1 (top-left) | `grill` | `flat` / `beaked` |
| 2 (top-right) | `stitched plate` | `flat` / `beaked` (no signal-red slash; Vandal slash is a separate part) |
| 3 (bottom-left) | `riveted plate` | `flat` / `beaked` (Vozinha-lineage riveted bar) |
| 4 (bottom-right) | `pleated cloth` | `flat` / `beaked` |

## Notes for `trace.py`
- All 8 panels use solid filled cut-paper shapes (no thin outline-only edges), plain `#F3E7D2` ground, zero signal red, and clearly exposed dark `#231A23` eyes on flat `#CCB8A0` sand skin so `--align eyes --eye-gap 46` detects both eyes directly.
- Both `sand` dummy heads contrast against dark masks (`grill`, `riveted plate`, `pleated cloth`) and the framed `bone` `stitched plate` mask for clean mask isolation.
