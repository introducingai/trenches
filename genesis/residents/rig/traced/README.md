# Traced parts (rule 5, AGENTS.md)

Each SVG here was traced with `../trace.py` from a palette-locked Gemini part sheet archived under
`archive/targets/part-sheets/`, with its prompt beside it. Heads are aligned in code: eye midpoint on
the rig eye line (y=115 on the 256 grid), centred on x=128, eyes 46 grid units apart.

| Part | Source | Command | Bytes |
| --- | --- | --- | --- |
| heads/anvil.svg | sheet1-bare-heads-2x2.jpg, panel 1 | `--box 6,6,506,506 --align eyes --eye-gap 56 --island 6` (wide-set eyes, so a wider gap keeps Anvil at founder scale) | see file |
| heads/crest.svg | sheet3-crest-clean.png (brow patch removed) | `--box 0,0,1024,1024 --align eyes --eyes 398,448,600,450 --eye-gap 46` | see file |
| heads/fan.svg | sheet1-bare-heads-2x2.jpg, panel 3 | `--box 6,518,506,1018 --align eyes --eye-gap 46` | see file |
| heads/dome.svg | sheet1-dome-front.jpg | `--box 0,0,1024,1024 --align eyes --eye-gap 46 --tol 4 --island 30` (the source is a full 1024 frame, twice the detail of a sheet panel; the default tolerance made an 11 KB head and put 305 Dome genomes over 24 KB, T-027) | see file |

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

**Lost sand halves (14 Dec).** The sheets draw masks on sand stand-in heads, and the masks' shadow side is drawn in
sand too, so the tracer drops it as head. Riveted lost the right half of its mouth plate, which left a hole the face
showed through. Its parts are imported with `--mask --underlay '$plate' --close 4`, which fills the hole in the plate's
ink (the other masks have no hole; on them the fill only adds a pale rim, so they keep the plain `--mask` import).
Stitched lost its whole right half and its trace held no outline to fill from, so it was redrawn as Sheet 2b
(T-028, PR #80): one bone plate, no sand. Traced from `sheet2b/sheet2b-stitched-mask-1x2.png` with `--align eyes
--isolate part`, flat `--box 10,10,662,746 --eye-gap 56`, beaked `--box 682,10,1334,746 --eye-gap 40.5` (at 46 the
beak tip crosses the head line and the import drops the plate), then `import_traced.py --mask --keep-ink --underlay
'$plate' --close 4`. `--keep-ink` keeps its stitches and outline in ink: the plate is bone on dark faces, so the
ink-to-sand swap is not needed and would wash the stitches out. Sheet rule from
now on: no mask or trait part is drawn in the stand-in head's ink.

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
left of Anvil's skull, where its traced outline is dashed; the Dome head was 11 KB; re-traced at `--tol 4 --island 30` it is 8 KB, and the heaviest Dome genome is 23.3 KB
(was 26.4 KB). `qa/compat.py` now checks each kin's heaviest genome per craft.

The eight traced masks are parts too (`import_traced.py --mask`): plum becomes `$shade` (plum on light faces, sand on
dark ones), bone becomes `$plate`, stray bone from the stand-in head is dropped. Hand-cut heads and masks are kept
under `../handcut/`.

Cowl was traced with typed-in eye positions (its hood hides the eyes from detection) that sat about 4 grid units
right of centre, so its masks looked off-centre. `heads/cowl.svg` is shifted 14 px left (1024 scale) so its face
centres on x=128 (Mr G spotted it, 14 Dec).

## Trait-test parts (Sheets 31, 31b, 32; approved by Mr G 14 Dec)

Traced with `trace.py --align eyes --eye-gap <56 Anvil, 46 others> --isolate part`: the new `part` mode keeps
whatever isn't the plain sand stand-in head, its ground or its two eyes, plus sand islands the part edges all round
(lens highlights). Imported with `import_traced.py`: headgear and bandanas as drawn; tooth grill and toothpick with
`--mask`; the toothpick also with `--underlay s --close 4`, since its sand pick touches the stand-in's face.

| Part | Source | Box |
| --- | --- | --- |
| headgear/shades.wide | sheet31b, left | 10,10,662,746 (gap 56) |
| headgear/shades.tall | sheet31, panel 2 | 518,6,1018,506 |
| headgear/shades.swept | sheet31, panel 3 | 6,518,506,1018 |
| headgear/dish.tall | sheet31b, right | 682,10,1334,746 |
| masks/bandana.flat | sheet32, panel 1 | 6,6,506,506 (gap 56) |
| masks/bandana.beaked | sheet32, panel 2 | 518,6,1018,506 |
| masks/toothgrill.flat | sheet32, panel 3 | 6,518,506,1018 (gap 56) |
| masks/toothpick.flat | sheet32, panel 4 | 518,518,1018,1018 (gap 56) |

Known: the dish reads small, and the toothpick is thin at thumbnail size.

## Face ink (T-027, 14 Dec; corrected 15 Dec)

`compose.py` picks the mask roles ($mask, $plate, $shade, $line) from the face ink: a kin's `faceInk` in `rig.json`
if set, otherwise its skin. `qa/compat.py` checks the declared face ink against the rendered mouth zone.
On 14 Dec Spire and Hook were given `"faceInk": "i"` because their faces rendered dark. That was a fill loss, not
their drawing: see "Solid necks and faces" below. With the fill fixed their faces are bone like their sources, and
no kin sets `faceInk` today.

## Masks fit the wearer (15 Dec)

A mask part is one shape per face class, but kin differ in eye gap (Anvil 56, Heart 54, the rest 46). `compose.py`
scales each mask about the point between the wearer's eyes by wearer gap / fit gap. The fit gap is the eye gap the
mask was traced to fit: `rig.json` `fitGap` lists those traced at 56 (stitched.flat, bandana.flat, toothgrill.flat,
toothpick.flat); every other mask is 46. Before this, Sheet 2b's stitched mask (traced at 56) was a fifth too big on
the 46 kin (Mr G, 15 Dec), and the 46 masks were small on Anvil and Heart. The part files are unchanged.

## Solid necks and faces (15 Dec)

Fan, Dome, Spire and Hook draw their necks (and Spire's and Hook's faces) with strokes that stay open at the
bottom, so `--underlay b --close 10` could not close the silhouette: the neck stayed hollow and the dark disc and the
garment's dark inside showed through (Mr G spotted the gap at the neck, 15 Dec). They are now imported like Anvil,
with `--hull`: `import_traced.py traced/heads/<kin>.svg parts/head/<kin>.part --tags kin=<kin> slot=neck --underlay b
--close 10 --hull`, plus their two eye lines. Crest, Heart and Cowl close without it and are unchanged.
Known: Spire shows a thin seam line down its forehead that its source does not have.
