# Part Sheet 31b — Above-Neck Trait Test Redraws (T-026b)

Reference source sheet for `genesis/residents/rig/trace.py`, redrawing the two Sheet 31 panels sent back by Mr G on 14 Dec (`pushed-up shades` on the `wide` Anvil crown and `rooftop dish` on the `tall` Dome crown) on neutral `sand #CCB8A0` stand-in silhouettes built directly from `genesis/residents/rig/traced/heads/{anvil,dome}.svg` in the locked 10-ink Genesis Palette v2.

All framing, eye clearance, crown span, and top-mount dish placement were achieved directly in the raw Nano Banana image (`1344×756`, 1:1 with zero post-generation reframing or compositing).

## Files

| File | Description | Format / Verification |
| --- | --- | --- |
| `sheet31b-headgear-redraws-1x2.png` | 1×2 sheet: wide-crown `pushed-up shades` on `anvil` (left) and top-mounted `rooftop dish` on `dome` (right) | `1344×756` indexed PNG, Palette v2 body inks only (`0` off-palette px, `0` signal-red px, `0.0%` eye cover, `0 px` crown overhang) |
| `sheet31b-headgear-redraws-1x2.raw.jpg` | Raw Nano Banana output for Sheet 31b | `1344×756` JPEG (`0` nearest-to-signal px) |
| `sheet31b-headgear-redraws-1x2.prompt.txt` | Verbatim generation prompt for Sheet 31b | Plain text |

## Panel Map — Sheet 31b (`sheet31b-headgear-redraws-1x2.png`)

Recommended `trace.py --box` crops (10 px inside the 4 px ink borders so no border pixels enter the crop):
- **Panel 1 (left):** `--box 10,10,662,746` (`652×736`)
- **Panel 2 (right):** `--box 682,10,1334,746` (`652×736`)

Eye coordinates and part bounds below are in each crop's local `652×736` pixel coordinates.

| Panel | Part name | Layer | Class (stand-in head) | Eyes (`652×736` crop px) | Part bbox (`x`, `y`), crown check & notes for `trace.py` |
| --- | --- | --- | --- | --- | --- |
| 1 (left) | `pushed-up shades` | `headgear` | `wide` (`anvil`) | `(249.5, 337.0)`, `(396.5, 337.0)` (`dx=147.0`) | `part x=[89..556]` (`w=468`), `y=[203..309]` (`18 px` gap above `eye_y=[327..347]`). `crown x=[76..570]` (`w=495`): `inside_crown=True` (`0 px` overhang), `navy` lenses `w=256` (`51.7%`), full frame + wraparound arms `w=468` (`94.5%` of crown width, arms gripping outer crown edges). Solid `ink` frame, `navy` lenses, interior flat `sand` highlight slashes (preserve enclosed `sand` shapes inside `navy` lenses during isolation). |
| 2 (right) | `rooftop dish` | `headgear` | `tall` (`dome`) | `(261.0, 338.0)`, `(389.5, 338.5)` (`dx=128.5`) | `part x=[269..364]` (`w=96`), `y=[45..157]` (`171 px` above `eye_y=[328..349]`, `45 px` headroom below top border). `crown x=[214..539]` (`w=326`), `head x=[186..539]` (`w=354`): `inside_crown=True` (`0 px` overhang — `55 px` inside left crown edge, `175 px` inside right crown edge; `part_w / crown_w = 29.4%`). Compact `plum`/`ink` mount & short vertical stalk centered on top ridge of crown, `navy`/`mint` dish bowl tilted up-left with `ink` rim and `mustard` feed tip. Zero `sand` pixels inside the part — lifts cleanly with `lab != SAND` above eyes. |

## Notes for `trace.py`
- Both panels have crisp horizontal `ink` eyes surrounded by an unbroken `sand` ring (`0` non-sand pixels in a 2 px ring around every eye), so `trace.py`'s `find_eyes()` auto-detects both eyes cleanly without manual `--eyes` overrides.
- Use `--align eyes --eye-gap` matching `anvil` / `dome` traced head eye gaps (since the `1344×756` 1×2 panels are ~`1.31×` larger than the `512×512` Sheet 31 panels, `--align eyes --eye-gap` scales them automatically onto the shared rig).
- On Panel 1 (`pushed-up shades`), preserve the two `sand #CCB8A0` highlight slashes enclosed inside the `navy #2B425F` lenses when isolating above eyes.
