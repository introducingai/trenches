# Part Sheets 31–32 — Above-Neck Trait Test (T-026)

Reference source sheets for `genesis/residents/rig/trace.py`, testing the eight new above-neck parts from the 13 Dec trait pass (`context/proposals/trait-inspiration-malokera.md`) on neutral `sand #CCB8A0` stand-in silhouettes derived directly from the real traced heads (`genesis/residents/rig/traced/heads/{anvil,dome,crest}.svg`) at rig scale and styled to the locked 10-ink Genesis Palette v2 founders sheet (`genesis/archive/targets/palette-v2/founders-pfp-2x2.png`).

All framing, eye clearance, crown fit, and chin stop heights were achieved directly in the raw Nano Banana v2 images (`1024×1024`, zero post-generation reframing or compositing).

## Files

| File | Description | Format / Verification |
| --- | --- | --- |
| `sheet31-headgear-by-crown-2x2.png` | 4 headgear parts on traced `anvil` (wide), `dome` (tall), `crest` (swept), and `dome` (tall) neutral `sand` heads | `1024×1024` indexed PNG, Palette v2 body inks only (`0` off-palette px, `0` signal-red px, `0.0%` eye cover) |
| `sheet31-headgear-by-crown-2x2.raw.jpg` | Raw Nano Banana output for Sheet 31 | `1024×1024` JPEG (`0` nearest-to-signal px) |
| `sheet31-headgear-by-crown-2x2.prompt.txt` | Verbatim generation prompt for Sheet 31 | Plain text |
| `sheet32-masks-by-face-2x2.png` | 4 masks on traced `anvil` (flat), `crest` (beaked), `anvil` (flat), and `anvil` (flat) neutral `sand` heads | `1024×1024` indexed PNG, Palette v2 body inks only (`0` off-palette px, `0` signal-red px, `0.0%` eye cover) |
| `sheet32-masks-by-face-2x2.raw.jpg` | Raw Nano Banana output for Sheet 32 | `1024×1024` JPEG (`0` nearest-to-signal px) |
| `sheet32-masks-by-face-2x2.prompt.txt` | Verbatim generation prompt for Sheet 32 | Plain text |

## Panel Map — Sheet 31 (`sheet31-headgear-by-crown-2x2.png`)

Panel crop boxes (inside 4 px ink borders): P1 `4,4,510,510`, P2 `514,4,1020,510`, P3 `4,514,510,1020`, P4 `514,514,1020,1020`. Eye coordinates below are in local `512×512` panel pixels (`0..511`), matching `trace.py --eyes x1,y1,x2,y2` after subtracting the crop origin `(4,4)` as appropriate.

| Panel | Part name | Layer | Class (stand-in head) | Eyes (`512×512` panel px) | Part bbox (`x`, `y`) & notes for `trace.py` |
| --- | --- | --- | --- | --- | --- |
| 1 (top-left) | `pushed-up shades` | `headgear` | `wide` (`anvil`) | `(199.0, 227.0)`, `(310.5, 227.0)` (`dx=111.5`) | `x=[153..357]`, `y=[130..212]` (strictly above `eye_y=[220..234]`). Solid `ink` frame, `navy` lenses, interior `sand` highlight slashes — keep enclosed `sand` shapes inside the `navy` lenses when isolating above eyes. |
| 2 (top-right) | `pushed-up shades` | `headgear` | `tall` (`dome`) | `(206.0, 228.0)`, `(303.5, 228.0)` (`dx=97.5`) | `x=[164..348]`, `y=[129..203]` (strictly above `eye_y=[221..235]`). Same wraparound shades fitted to `tall` crown; keep enclosed `sand` lens highlights when isolating. |
| 3 (bottom-left) | `pushed-up shades` | `headgear` | `swept` (`crest`) | `(212.0, 228.5)`, `(293.5, 227.5)` (`dx=81.5`) | `x=[151..358]`, `y=[133..214]` (strictly above `eye_y=[220..236]`). Same wraparound shades fitted to `swept` crown; keep enclosed `sand` lens highlights when isolating. |
| 4 (bottom-right) | `rooftop dish` | `headgear` | `tall` (`dome`) | `(206.0, 228.0)`, `(303.5, 228.5)` (`dx=97.5`) | `x=[121..228]`, `y=[44..167]` (strictly above `eye_y=[221..236]`). `plum`/`ink` mount & stalk, `navy`/`mint` dish bowl facing up-left, `mustard` feed tip. No `sand` pixels inside the part — lifts cleanly with `lab != SAND` above eyes. Note: combined with `dome` full head (`x=[149..417]`, `w=269`) total width is `296` (`+10.0%`); relative to upper crown alone (`x=[171..417]`, `w=247`) the tilted dish rim projects `50 px` past the left forehead edge. |

## Panel Map — Sheet 32 (`sheet32-masks-by-face-2x2.png`)

Panel crop boxes: P1 `4,4,510,510`, P2 `514,4,1020,510`, P3 `4,514,510,1020`, P4 `514,514,1020,1020`. All four masks sit strictly below `eye_y` (`220..235`) and strictly above `rig.json` `zones.head.maxY` (`194` on 256 grid = `388 px` in `512×512` panel space).

| Panel | Part name | Layer | Class (stand-in head) | Eyes (`512×512` panel px) | Part bbox (`x`, `y`) & notes for `trace.py` |
| --- | --- | --- | --- | --- | --- |
| 1 (top-left) | `bandana mask` | `mask` | `flat` (`anvil`) | `(199.5, 227.5)`, `(311.0, 227.0)` (`dx=111.5`) | `x=[169..406]`, `y=[238..379]` (`<= 388`). Folded `terracotta` triangle with `rust` fold planes and right-side knot. Zero `sand` inside the mask — lifts cleanly with `trace.py --isolate below-eyes`. |
| 2 (top-right) | `bandana mask` | `mask` | `beaked` (`crest`) | `(212.0, 228.0)`, `(293.0, 227.5)` (`dx=81.0`) | `x=[180..389]`, `y=[243..367]` (`<= 388`). Beaked angular variant of the `terracotta`/`rust` folded bandana with right-side knot. Zero `sand` inside the mask — lifts cleanly with `--isolate below-eyes`. |
| 3 (bottom-left) | `tooth grill` | `mask` | `flat` (`anvil`) | `(199.5, 227.5)`, `(310.5, 227.0)` (`dx=111.0`) | `x=[166..343]`, `y=[252..355]` (`<= 388`). `ink` backing plate, `plum` side tabs, 6-column `mustard` tooth blocks with crisp `ink` gaps (two rows of 6 blocks). Drawn in `mustard` rather than `sand` so `--isolate below-eyes` lifts every tooth block cleanly off the `sand` dummy head. |
| 4 (bottom-right) | `toothpick` | `mask` | `flat` (`anvil`) | `(199.0, 227.5)`, `(311.0, 227.0)` (`dx=112.0`) | `x=[167..379]`, `y=[247..362]` (`<= 388`). Plain `plum` mouth plate with `ink` seam trim and one `sand` toothpick stick edged in `ink` projecting diagonally (`24.3°`) from the right corner into the `bone` ground (`6.8 px` sand fill / `9.1 px` full stick at 512 px = `13.7 px` / `18.2 px` at 1024 px, well over the `>= 4 px` requirement). Note for `trace.py`: preserve the `sand` stick pixels enclosed by its `ink` border and protruding outside the dummy head contour so `--isolate below-eyes` does not strip the `sand` fill of the stick. |

## Notes for `trace.py`
- Both sheets match the exact scale and eye line of `genesis/residents/rig/traced/heads/{anvil,dome,crest}.svg` (`eye_y ≈ 227–228.5` on `512×512`). Every panel has crisp horizontal `ink` eyes surrounded by an unbroken `sand` ring (`0` non-sand pixels in a 2 px ring around every eye), so `trace.py`'s `find_eyes()` auto-detects both eyes on all eight panels without manual `--eyes` overrides.
- **Sand-interior note for isolation:** On Sheet 31 panels 1–3 (`pushed-up shades`), the flat lens highlight slashes are `sand #CCB8A0` completely enclosed inside `navy #2B425F` lenses; on Sheet 32 panel 4 (`toothpick`), the toothpick stick fill is `sand #CCB8A0` enclosed by `ink #231A23` edges and protruding past the right cheek into the `bone` ground. Isolation logic should preserve `sand` regions enclosed inside non-sand part contours (or outside the dummy head silhouette) rather than stripping every `sand` pixel globally.
