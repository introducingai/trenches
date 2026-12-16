# After Rain • illustration and fit review • 16 December 2026

Mr G flagged a loss of definition, drawing and colour. Keep the [eight illustrated pairs from #103](https://github.com/introducingai/trenches/tree/1ee061eec8366840c234d9bf3d4ea0921de547d6/genesis/archive/targets/after-rain/plates) at the front of every visual review. The old `residents.html` drawings reuse a face and a uniform so a change of fit is easy to see. That simplification flattened the eyelids, cheek planes, neck shadows, seams and costume. The original files are intact.

## Review the artwork

Open the private [gallery](https://trenches-after-rain-3d.z3c4.chatgpt.site/residents.html) and [ink comparison](https://trenches-after-rain-3d.z3c4.chatgpt.site/residents.html#vectors), or use the local instructions below. The two drawings in `ink/` test how much of a 627 px source portrait can survive in an editable vector. The original, expanded inks and v2 views separate contour loss from colour loss. Only the colours change between the two SVGs. Paper grain is optional in the private viewer and absent from the files.

| Detail | Expanded study | Inks used from v2 | UTF-8 bytes |
| --- | ---: | ---: | ---: |
| Dome • veining, mirror rim, raised collar, film loop | 88 colours | 7 | 9,915 |
| Hook • cobalt petals, lapel, carnation, film perforations | 107 colours | 8 | 14,188 |

Both drawings stay under the 24,576 byte ceiling. These unsigned studies have no red signal, no assigned probability and no interchangeable rig yet. The compact versions expose a real weakness in the current conversion, where several planes around the cheeks and jaw collapse to sand. Preserve distinct light and shadow shapes when tuning those assignments. Keep the production palette, genomes, birth cuts, founder masks and catalogue unchanged.

From the `ink` folder run `node proof.mjs` under Node 24. It writes the two v2 files and checks geometry, colours, local references and size. If the #103 commit is present in your clone, it also builds `compare.html` with the source portraits. Otherwise run `node proof.mjs /path/to/rain-1.webp` with the first original plate from the link above. The script verifies its SHA-256. Keep the generated files local.

## The private Field

[Preview the coast](https://trenches-after-rain-3d.z3c4.chatgpt.site) at Site source `e5ad1c119b`. Start at The Field, visit the four landmarks below, then The Shell. Presentation copy is English. Keep founder names on the pair cards and wait for Mr G’s list of permitted Portuguese trait labels. Preserve stored identifiers. The mainland has one tidal boundary and connected dry routes. The Three.js scene adds stepped housing, denser plantings, landmark geometry, local light, contact shading, reflections and salt haze. Film stills are separate Blender Cycles views of the scene. The live GPU pass still needs hardware review. Public Field and Kyun remain unchanged.

## Technical fit tests

Use the same rig v1 grid (256 units at 4×), disc and coat across eight right turns. Hook has a raised skull with a small reversed tip. Dome extends back in a long arc. Compare the two with masks on, then remove the masks and check the eyes and upper lip. Try the circle crop at 32 and 64 px. The common uniform is a fit fixture. Bare faces are diagnostic views with no assigned rarity. Neither view generates a mint recipe.

| Founder | Study | Signal | Landmark |
| --- | --- | --- | --- |
| Lobo #0006 | Dome, pleated mask, mirror and crown seam | Film tab | The Beacon |
| Dr. Graft #0009 | Dark Crest, stitched beak and sash | Slash | The Suture |
| Console #3132 | Broad Anvil, grille and cowl robe | Brush tip | The Gateway |
| Vozinha #0043 | Fan, rivets, straps and brow seams | Paste seal | The Printworks |

## Reproduce the fit tests

Run `node check.mjs` here with Node 24. To export every drawing, run `node check.mjs /tmp/terra-firme-review` with a fresh directory. The check tests 20 SVGs, palette membership, red paint counts, shared layers, beak separation and size. The largest is Lobo at 9,274 bytes. After the thumbnail review, Hook’s rear point was extended, Cowl and Crest received stronger highlights, and Vozinha’s pot moved inward. All four solid red signals fit a centred 1024 px circle on the Inkscape raster proofs. The layer checks do not establish pixel fit. The proposed paths still need human review and production compatibility tests. No changes to the production parts library, recipe sizes or founder dictionaries.

## Claude • independent review

Start with the two new illustrations. Report which eyelids, temple markings, jaw planes, neck shadows, seams and film holes disappear in each colour treatment. Keep any anatomy corrections separate from changes in ink assignment. Review the rig independently against #102, #103 and the paired concepts in #105. Run check.mjs. Compare each 1024 square with its 64 and 32 px circular crops. Inspect Hook versus Heart as well as Dome, far-eye contrast, neck attachment, mark survival, tool clearance and full coverage of the mouth. Flag a failing kin and layer by name. Check each of the four founder studies against founders.json, especially colour assignments and signals. Review #106 on the actual post-filter lists before proposing any rarity change. Leave the generator and dictionaries unfrozen.

## Agy • next three sheets

1. Use the #103 portraits and the expanded drawings in ink/ as visual references. Start with Hook and Dome on the production rig. Preserve individually drawn eyelids, cheek contours and tailored collars at their shared attachment points. Work within v2 for any production submission. Show the original, the drawing and its proposed production treatment before expanding the other six kin. Export a registered overlay for eye centres, jaw and neck socket. Match the bare and masked renders exactly outside the mask. Widen Heart above the slender socket. Keep Spire and Cowl drapery within the head zone. Confirm Cowl and Crest edges survive at 32 px. Check in the native tracing and compatibility pipeline before replacing any part.
2. Test two uncommon flat designs and one candidate for the 1% tier across the seven flat kin. Use a knotted cloth, a folded poster seam and an inlaid grille as starting points. Draw a separate uncommon, rare and 1% fit for the Crest beak. Leave room for a single Vandal slash. Show the failure cases beside successes. No new probabilities or tier names.
3. Fit one common and one 1% candidate to each eligible crown class. Try a plain cap and a miniature listening dish. Keep Cowl hood-only. Check the crown-line conflicts in #106, then queue the garment and overlay gaps from its table. Preserve the founder-only mirror, brow, crest stitching and signals. Deliver editable parts, recipes, compatibility results and native size reports.

The artwork here is a set of alternate drawings for comparison. Production integration belongs in a separate branch from genesis/production-kit after review.
