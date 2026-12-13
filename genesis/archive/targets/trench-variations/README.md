# Trench-Family 2×2 Variation Sheets (reference only · locked palette)

AI-generated variation sheets in this directory are **art-direction references only**. They never ship as token art (see `../../../AGENTS.md` rule 5 and `../../../Genesis-Production-Standard.md`).

Each 2×2 sheet shows four real **catalogue v3** editions from its trench family — including the family's founder and all four rock beds (`Ironstone`, `Chalk`, `Grey marl`, `Ochre shale`) differentiated strictly via band orders of the five locked inks in `../../../palette.json` (`#F3E7D2`, `#171613`, `#F24723`, `#B88D48`, `#4D7062`).

Every sheet was generated directly from a 2×2 guide rendered with `genesis/parcels/render.py` (`guides/guide_grid_*.png`) to preserve each real edition's exact footprint and cut geometry, then upscaled **4×**, quantized strictly to the five locked inks with 3×3 mode despeckling, and downscaled with Lanczos so diagonal edges anti-alias cleanly between the five inks.

## Edition Index (Top-Left, Top-Right, Bottom-Left, Bottom-Right)

| Sheet | Family | Top-Left | Top-Right | Bottom-Left | Bottom-Right |
| --- | --- | --- | --- | --- | --- |
| `returned-enclosure-2x2.png` | Returned enclosure | `#3132` Ironstone (founder · 1 slot, 2 win · 99 B) | `#0010` Chalk (1 slot, 1 win · 91 B) | `#0041` Grey marl (1 slot, 3 win · 107 B) | `#0017` Ochre shale (1 slot, 0 win · 83 B) |
| `evaluation-comb-2x2.png` | Evaluation comb | `#0043` Ironstone (founder · 5 slots · 123 B) | `#0002` Chalk (7 slots · 143 B) | `#0007` Grey marl (3 slots · 107 B) | `#0024` Ochre shale (6 slots · 133 B) |
| `folded-traverse-2x2.png` | Folded traverse | `#0009` Grey marl (founder · 485 B) | `#0004` Chalk (465 B) | `#0016` Ochre shale (485 B) | `#0071` Ironstone (493 B) |
| `sounding-court-2x2.png` | Sounding court | `#0006` Chalk (founder · 4 win · 145 B) | `#0049` Ochre shale (5 win · 169 B) | `#0013` Ironstone (4 win · 157 B) | `#0054` Grey marl (5 win · 169 B) |

Note: `#0023` (Folded traverse, Ochre shale) initially hit `ValueError: The framed trace would obscure the parcel` in `parcels/render.py`, so `#0016` (485 B) was selected instead (worth noting for future full-catalogue extrusion / framing checks).

Each target sheet has its verbatim generation prompt beside it (`*.prompt.txt`) and its matching `parcels/render.py` 2×2 guide grid in `guides/`.
