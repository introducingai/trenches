# Part Sheet 2b — Full-Face Stitched Mask (`flat` & `beaked`) for T-028

Reference source sheet for `genesis/residents/rig/trace.py`, replacing the Sheet 2 stitched mask (whose sand-shaded right half was dropped by the tracer) with a symmetric full-face stitched plate on neutral `sand #CCB8A0` stand-in silhouettes derived directly from `genesis/residents/rig/traced/heads/{anvil,crest}.svg` in the locked 10-ink Genesis Palette v2.

All framing, eye clearance, closed ink outlines, bold cross-stitches, and zero-sand interior plate fills were achieved directly in the raw Nano Banana image (`1344×756`, 1:1 with zero post-generation reframing or compositing).

## Files

| File | Description | Format / Verification |
| --- | --- | --- |
| `sheet2b-stitched-mask-1x2.png` | 1×2 sheet: full-face `stitched` mask on `anvil` (`flat`, left) and `crest` (`beaked`, right) neutral `sand` stand-in heads | `1344×756` indexed PNG (`mode P`), Palette v2 body inks only (`0` off-palette px, `0` signal-red px, `0.0%` eye cover, `0` sand px inside either mask) |
| `sheet2b-stitched-mask-1x2.raw.jpg` | Untouched raw Nano Banana output for Sheet 2b | `1344×756` JPEG (`0` nearest-to-signal px) |
| `sheet2b-stitched-mask-1x2.prompt.txt` | Verbatim generation prompt for Sheet 2b | Plain text |

## Panel Map — Sheet 2b (`sheet2b-stitched-mask-1x2.png`)

Recommended `trace.py --box` crops (10 px inside the 4 px ink borders so no border pixels enter the crop):
- **Panel 1 (left — `flat`):** `--box 10,10,662,746` (`652×736`)
- **Panel 2 (right — `beaked`):** `--box 682,10,1334,746` (`652×736`)

Eye coordinates and mask bounds below are in each crop's local `652×736` pixel coordinates.

| Panel | Part Name | Layer | Class (stand-in head) | Eyes (`652×736` crop px) | Bounds, verification & notes for `trace.py` |
| --- | --- | --- | --- | --- | --- |
| 1 (left) | `stitched` | `mask` | `flat` (`anvil`) | `(248.5, 328.0)`, `(397.5, 328.0)` (`dx=149.0`) | Crop bbox `x=[186..464]`, `y=[330..525]`; `eye_cover=0.0%` (`ring_non_sand=0`). Closed `ink` perimeter enclosing `21,486 px` solid `bone` and **`0 px` `sand`**. Bold `plum` cheek gussets, `mustard` corner rivets, center seam width `6.0 px` in crop (`9.0 px` at 1024, req `>= 4 px`). Recommended trace: `--align eyes --eye-gap 56 --isolate part` + `import_traced.py --mask --underlay '$plate' --close 4` → `1,839 B`, rig 256-grid `x=[76.0..181.0]`, `y=[115.0..189.0]` (`<= head.maxY = 194`). |
| 2 (right) | `stitched` | `mask` | `beaked` (`crest`) | `(268.0, 329.0)`, `(375.5, 328.0)` (`dx=107.5`) | Crop bbox `x=[202..450]`, `y=[326..532]`; `eye_cover=0.0%` (`ring_non_sand=0`). Closed `ink` perimeter enclosing `16,895 px` solid `bone` and **`0 px` `sand`**. Solid `plum` cheek gussets (no hollow sand cutouts), center seam width `4.0 px` in crop (`6.8 px` at 1024, req `>= 4 px`). Recommended trace: `--align eyes --eye-gap 40.5 --isolate part` (matches `traced/heads/crest.svg`'s native 1:1 eye gap of `40.35` grid units) + `import_traced.py --mask --underlay '$plate' --close 4` → `1,387 B`, rig 256-grid `x=[82.0..176.5]`, `y=[113.0..192.0]` (`<= head.maxY = 194`). *(Note: passing `--eye-gap 46` scales the stand-in up `1.14×`, pushing the beak tip to `y = 202.5`.)* |

## Notes for `trace.py` & `import_traced.py`
- **Zero sand inside the mask:** Both panels have `0` `sand #CCB8A0` pixels inside their closed `ink #231A23` outer outlines (both halves are solid `bone #F3E7D2`; cheek side panels are solid `plum #3B2C3F`).
- **Eye auto-detection:** Both panels have crisp horizontal `ink` eyes surrounded by an unbroken `sand` ring (`0` non-sand pixels in a 2 px ring), so `trace.py`'s `find_eyes()` detects both eyes automatically with no `--eyes` override.
- **Full-plate fill:** Because `trace.py --isolate part` drops `bone` ground, importing the traced SVG with `import_traced.py --mask --underlay '$plate' --close 4` fills the entire closed `ink` perimeter cleanly in `$plate` (`bone` on dark faces, `sand` on light faces) — verified via read-only dry-run across `anvil`, `dome`, `cowl`, and `crest`. Note: on dark `faceInk: i` kin (`crest`), `--mask` maps `ink -> $line -> sand` over the `bone` `$plate`, which reads cleanly (keeping fixed `i` for the stitches is also an option if higher ink-on-bone contrast is desired on `crest`).
