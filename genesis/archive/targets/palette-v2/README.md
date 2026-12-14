# Genesis Palette v2 — Canonical Art-Direction Targets

> **Reference only.** Every image in this directory is an art-direction target for Claude's SVG rig, founder bust redraws, open-edition kin parts, chaos-layer parts, and close-up architectural Trench #3132 renderer. None of these rasters are shipped as token art.

All six PNGs are 4×-supersampled nearest-ink quantized strictly to the **10 locked Genesis Palette v2 inks** (`genesis/palette.json` in PR #42) and Lanczos-downscaled to `1024×1024` so edges anti-alias strictly between the locked inks:

| Ink | Hex | Role |
|---|---|---|
| `bone` | `#F3E7D2` | Paper ground & light planes |
| `sand` | `#CCB8A0` | Warm mid-paper, sandbags, contours |
| `ink` | `#231A23` | Plum-black disc, deep shadows, linework |
| `plum` | `#3B2C3F` | Hoods, robes, deep shadows |
| `navy` | `#2B425F` | Jackets, mineral strata, collars |
| `mint` | `#70C78D` | Fan crown, mineral seam, misregistration, rule-lines |
| `mustard` | `#CC893B` | Coats, ridge highlights, rule-lines |
| `terracotta` | `#BE4E29` | Regular body / robe / strata ink (never touches `signal` directly) |
| `rust` | `#933621` | Deep rock bands, splatter, dark robes |
| `signal` | `#F24723` | **Single accent only** (craft slot on Residents, interior wall slash on Trenches; ≤ 8% area) |

## Files

| File | Scope | Notes |
|---|---|---|
| `founders-pfp-2x2.png` | All 4 founder busts (`Anvil / Console`, `Crest / Dr. Graft`, `Fan / Avózinha`, `Dome / Lobo`) | Includes updated Assembly-garment Avózinha (straps, rivets, buckles, flat riveted mask, parallel comb-tine disc) and four distinct craft props (brush, blade, paste pot, film strip). |
| `avozinha-assembly.png` | Full-resolution standalone `Fan / Avózinha` bust | Assembly built terracotta/mustard jacket with navy stitched lapels, riveted shoulder plates, buckled plum straps, flat riveted mask (no grin), parallel-tine disc, paste pot & spatula with signal band. |
| `open-edition-kin-2x2.png` | All 4 open-edition kin (`Heart`, `Cowl`, `Spire`, `Hook`) | Translated from the Primordial heads (`Grafter`, `Distiller`, `Dramaturge`, `Trickster`) onto the shared bust rig in Palette v2. |
| `crest-vandal-chaos-2x2.png` | Chaos-layer study on the same `Crest / Vandal` bust | Tests all five chaos slots: (1) poster wall + tape + halftone, (2) survey contour map + mint misregistration + `07` stamp + crow sticker, (3) Cut Room hung-print wall + terracotta splatter + pin holes + torn corner, (4) night ink field + mint stars + brow redaction bar + riso speckle. |
| `trench-3132-acid-terracotta-block.png` | Trench #3132 close-up architectural Room-Cube (`Acid Terracotta` biome) | Wooden ladder, sandbags, corrugated iron + timber dugout doorway, fire step, duckboards, sculpted mountain ridge with cast shadows, single signal-red wall slash. |
| `trench-3132-rich-mineral-block.png` | Trench #3132 close-up architectural Room-Cube (`Rich Mineral` biome) | Companion biome in the same architectural grammar, quantized to Palette v2. |

## Key Rig & 64 px Catches Noted for SVG Implementation

- **Tape strips (chaos panel 1):** Render as opaque `bone`/`sand` cut-paper strips with notched edges (no opacity/alpha, per `qa/palette.py`).
- **Dark fields vs. dark crowns (chaos panel 4):** `plum` (`#3B2C3F`) merges into `ink` (`#231A23`) night sky at 64 px; enforce a light ring/misregistration rim or contrast check between head/crown and field when `disc == none`.
- **Cut Room wall (chaos panel 3):** Keep the disc or lighter `sand` picture frames behind the head box so frame borders don't fuse into dark crowns at 64 px.
- **Linework pairing:** `Console` (#3132 Returned enclosure) uses nested squares; `Avózinha` (#0043 Evaluation comb) uses parallel tines; `Dr. Graft` (#0009 Folded traverse) uses fractured zigzags; `Lobo` (#0006 Sounding court) uses concentric orbits.
