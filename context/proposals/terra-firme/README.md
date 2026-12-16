# Terra Firme • 16 December 2026

Studio proposal for the Listening Coast queue. No catalogue, radix, mint or release changes. The proof is a single offline HTML file with hand-authored paths. Save residents.html and open it locally. The private [Field](https://trenches-after-rain-3d.z3c4.chatgpt.site) has the same [portrait viewer](https://trenches-after-rain-3d.z3c4.chatgpt.site/residents.html) at Site revision 5700093. Its four founder cards still show the earlier paired concept art from #105.

## Where the Field moved

Mr G asked to arrive on the continent. One tidal boundary runs along the western side of the settlement. A central excavation leads to a paved street, a shared performance square and hillside houses. Visitors reach all four landmarks over dry terrain. The owner-only preview uses a standalone copy of the Field scene with six stops. The Blender stills share its geometry and use separate materials and light. Browser WebGL still needs a hardware pass. Keep the public Field and Kyun services unchanged. These landmarks illustrate the map, and the Trench token renderer still owns the archaeological plan.

## What to judge

Use the same rig v1 grid (256 units at 4×), disc and coat across eight right turns. Hook has a raised skull with a small reversed tip. Dome extends back in a long arc. Compare the two with masks on, then remove the masks and check the eyes and upper lip. Try the circle crop at 32 and 64 px. The common uniform is a fit fixture. Bare faces are diagnostic views with no assigned rarity. Neither view generates a mint recipe.

| Founder | Study | Signal | Landmark |
| --- | --- | --- | --- |
| Lobo #0006 | Dome, pleated mask, mirror and crown seam | Film tab | O Farol |
| Dr. Graft #0009 | Dark Crest, stitched beak and sash | Slash | A Sutura |
| Console #3132 | Broad Anvil, grille and cowl robe | Brush tip | O Pórtico |
| Vozinha #0043 | Fan, rivets, straps and brow seams | Paste seal | A Oficina |

## Reproduce

Run `node check.mjs` here with Node 24. To export every drawing, run `node check.mjs /tmp/terra-firme-review` with a fresh directory. The check tests 20 SVGs, palette membership, red paint counts, shared layers, beak separation and size. The largest is Lobo at 9,274 bytes. After the thumbnail review, Hook’s rear point was extended, Cowl and Crest received stronger highlights, and Vozinha’s pot moved inward. All four solid red signals fit a centred 1024 px circle on the Inkscape raster proofs. The layer checks do not establish pixel fit. The proposed paths still need human review and production compatibility tests. No changes to the production parts library, recipe sizes or founder dictionaries.

## Claude • independent review

Review against #102, #103 and the paired concepts in #105. Run check.mjs. Compare each 1024 square with its 64 and 32 px circular crops. Inspect Hook versus Heart as well as Dome, far-eye contrast, neck attachment, mark survival, tool clearance and full coverage of the mouth. Flag a failing kin and layer by name. Check each of the four founder studies against founders.json, especially colour assignments and signals. Review #106 on the actual post-filter lists before proposing any rarity change. Leave the generator and dictionaries unfrozen.

## Agy • next three sheets

1. Redraw the right-facing fit on the production rig, starting with Hook and Dome. Export a registered overlay for eye centres, jaw and neck socket. Match the bare and masked renders exactly outside the mask. Widen Heart above the slender socket. Keep Spire and Cowl drapery within the head zone. Confirm Cowl and Crest edges survive at 32 px. Check in the native tracing and compatibility pipeline before replacing any part.
2. Test two uncommon flat designs and one candidate for the 1% tier across the seven flat kin. Use a knotted cloth, a folded poster seam and an inlaid grille as starting points. Draw a separate uncommon, rare and 1% fit for the Crest beak. Leave room for a single Vandal slash. Show the failure cases beside successes. No new probabilities or tier names.
3. Fit one common and one 1% candidate to each eligible crown class. Try a plain cap and a miniature listening dish. Keep Cowl hood-only. Check the crown-line conflicts in #106, then queue the garment and overlay gaps from its table. Preserve the founder-only mirror, brow, crest stitching and signals. Deliver editable parts, recipes, compatibility results and native size reports.

The artwork here is a set of alternate drawings for comparison. Production integration belongs in a separate branch from genesis/production-kit after review.
