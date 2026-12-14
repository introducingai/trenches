# Traced parts (rule 5, AGENTS.md)

Each SVG here was traced with `../trace.py` from a palette-locked Gemini part sheet archived under
`archive/targets/part-sheets/`, with its prompt beside it. Heads are aligned in code: eye midpoint on
the rig eye line (y=115 on the 256 grid), centred on x=128, eyes 46 grid units apart.

| Part | Source | Command | Bytes |
| --- | --- | --- | --- |
| heads/anvil.svg | sheet1-bare-heads-2x2.jpg, panel 1 | `--box 6,6,506,506 --align eyes --eye-gap 56 --island 6` (wide-set eyes, so a wider gap keeps Anvil at founder scale) | see file |
| heads/crest.svg | sheet3-crest-clean.png (brow patch removed) | `--box 0,0,1024,1024 --align eyes --eyes 398,448,600,450 --eye-gap 46` | see file |
| heads/fan.svg | sheet1-bare-heads-2x2.jpg, panel 3 | `--box 6,518,506,1018 --align eyes --eye-gap 46` | see file |
| heads/dome.svg | sheet1-dome-front.jpg | `--box 0,0,1024,1024 --align eyes --eye-gap 46` | see file |

## Open-edition heads (Sheet 3, PR #48)

| Part | Source panel | Command |
| --- | --- | --- |
| heads/heart.svg | sheet3-open-edition-heads-2x2.png, 1 | `--box 4,4,508,508 --align eyes --eye-gap 54` |
| heads/cowl.svg | 2 | `--box 516,4,1020,508 --align eyes --eyes 203,240,287,240 --eye-gap 46` |
| heads/spire.svg | 3 | `--box 4,516,508,1020 --align eyes --eye-gap 46` |
| heads/hook.svg | 4 | `--box 516,516,1020,1020 --align eyes --eye-gap 46` |

Cowl's hood and Spire's side drapes run below the neck socket: they need a "drape" zone exception in qa/compat.py.

## Masks (Sheet 2, PR #47)

Traced from `archive/targets/part-sheets/sheet2/sheet2-masks-{flat,beaked}-2x2.png` with
`--align eyes --eye-gap 46 --isolate below-eyes` (keeps only the worn mask: below the eyes, not the dummy head's sand,
not ground bone outside the head's outline, no bone outside the mask's own coloured outline, no stray head outlines). Panels: grill, stitched, riveted, pleated.
Every mask on all eight traced heads leaves both eyes uncovered (36 pairs checked).

Known: on bone-faced kin the stitched plate needs its bone recoloured to sand, and on Crest the dark masks need a
lighter body ink (the $plate / $mask contrast rule). Next: load traced parts into compose.py and qa/compat.py.

## Contour garments (Sheets 4–5, T-008, PR #54)

Traced with `--align none` from the palette-snapped panels (each 510 px panel maps to the 256 grid, so the collar line
lands at y≈180), then turned into parts with `import_traced.py --clothing --tags lineage=contour`: terracotta, rust and
mustard become `$body`, `$trim` and `$inner`, so the colourway recolours them; bone is dropped. These are the first
traced parts loaded into `compose.py` and checked by `qa/compat.py` (via the `d` cut line). The hand-cut wrap robe and
cowl robe they replace are kept in `../handcut/garment/`.

| Part | Source panel | Box |
| --- | --- | --- |
| garments/wraprobe.svg | sheet4-contour-garments-2x2.png, 1 | 0,0,510,510 |
| garments/cowlrobe.svg | sheet4, 2 | 514,0,1024,510 |
| garments/splitrobe.svg | sheet4, 3 | 0,514,510,1024 |
| garments/foldedcape.svg | sheet4, 4 | 514,514,1024,1024 |
| garments/poncho.svg | sheet5-contour-garments-2x2.png, 1 | 0,0,510,510 |
| garments/tabard.svg | sheet5, 2 | 514,0,1024,510 |
| garments/stoledrape.svg | sheet5, 3 | 0,514,510,1024 |
| garments/biasrobe.svg | sheet5, 4 | 514,514,1024,1024 |

## Heads and masks in the composer (14 Dec)

All eight traced heads are now parts (`parts/head/*.part`), imported with
`import_traced.py --tags kin=<kin> slot=neck --underlay <skin ink> --close 10` (Anvil adds `--hull`, its outline is
open under the left ear) plus two `eye` lines at y=115 (eye gap 56 Anvil, 54 Heart, 46 the rest). A traced head
carries its own neck, so it is drawn in the neck's place, under the collar. Known: a small square notch at the top
left of Anvil's skull, where its traced outline is dashed; the Dome head is 11 KB and should be re-traced lighter
before Dome kin wear traced headgear (Lobo's bust is 21 KB of the 24 KB budget).

The eight traced masks are parts too (`import_traced.py --mask`): plum becomes `$shade` (plum on light faces, sand on
dark ones), bone becomes `$plate`, stray bone from the stand-in head is dropped. Hand-cut heads and masks are kept
under `../handcut/`.

Cowl was traced with typed-in eye positions (its hood hides the eyes from detection) that sat about 4 grid units
right of centre, so its masks looked off-centre. `heads/cowl.svg` is shifted 14 px left (1024 scale) so its face
centres on x=128 (Mr G spotted it, 14 Dec).
