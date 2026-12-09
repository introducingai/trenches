# Eye Level Frontend Art Set (locked palette · 4× supersampled AA)

Frontend visuals composed strictly in the five locked inks from `../../../palette.json` (`#F3E7D2` bone, `#171613` ink, `#F24723` signal, `#B88D48` ochre, `#4D7062` verdigris). Never ship as onchain token art (see `../../../AGENTS.md` rule 5).

Every text-free base layer was upscaled **4×** (`5376 × 3024`), quantized strictly to the five locked inks with 3×3 mode despeckling, and downscaled with Lanczos directly into each final deliverable so diagonal edges anti-alias cleanly between the five inks.

## Release & Hold Status

| File | Dimensions | Release Status | Notes |
| --- | --- | --- | --- |
| `share-field-1200x630.jpg` | `1200 × 630` | **Ready for Field** | Composed with real `eye-level-wordmark.svg` (PR #19), stepped viewing slit filled with 4×-AA `source-field-slit.png`, `#F24723` stepped rule, and real Archivo outlines (`genesis/type/archivo-atlas.json`). Verified with `share-card.mjs`. |
| `share-strata-1200x630.jpg` | `1200 × 630` | **HOLD FROM PUBLIC USE** | Hold from public use until the **Strata** name is cleared. Composed with real `storefront/public/assets/signature.svg`, Archivo outlines, 4×-AA `source-strata-cross-section.png`, and real `#3132` stepped trace aperture (`genesis/public/trench/plate.svg`). Verified with `share-card.mjs`. |
| `strata-market-header-band.jpg` | `2560 × 640` | **HOLD FROM PUBLIC USE** | Hold from public use until the **Strata** name is cleared. ≥ 2,400 px wide text-free marketplace banner: vector `#171613` left field (40%), unbroken stepped `#F24723` stair seam, 4×-AA `source-strata-cross-section.png` right 60%, and real `#3132` stepped carrier-trace aperture top right. |
| `mint-hero.jpg` *(omitted — held)* | `1600 × 900` | **HOLD — pending Lobo SVG** | Held until `genesis/public/lobo/plate.svg` lands so all four founder plates are rendered from canonical SVGs. The 4×-AA character-free 4-trench base setting (`source-mint-setting.png`) and prompt (`mint-hero.prompt.txt`) are archived here ready for final composition. |

## Archived 4×-AA Text-Free Base Layers & Prompts

- `source-field-slit.png` + `share-field-1200x630.prompt.txt`
- `source-mint-setting.png` + `mint-hero.prompt.txt` *(HOLD pending `genesis/public/lobo/plate.svg`)*
- `source-strata-cross-section.png` + `share-strata-1200x630.prompt.txt` + `strata-market-header-band.prompt.txt` *(HOLD pending Strata name clearance)*
