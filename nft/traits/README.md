# Trench and resident birth inventory

Pair Press publishes two independent cabinets of 4,000 designs. A trench card describes a place; a resident card describes its own plate and habitual way of making a print. This inventory reads the current `trenchPlate`, `residentBirth` and `residentPlate` functions. The field’s [Pair Press profile](../../field/PAIR-PROFILE.md) documents the wallet-bound reference. The [estate-bound specimen](../DESIGN.md) uses the earlier bench artwork described below.

## What the field actually generates

Counts below cover all 4,000 trench card IDs in catalogue 3. Each plan prints in its assigned Pigment, whose name is indexed in the marketplace attributes. The pigment recipe and fictional origin travel inside the trench metadata. It uses 84 alternate shape seeds. Archived catalogue 1 used 30. All three snapshots can be regenerated independently. The four forms each have 1,000 editions. A conditional count uses only the relevant family. The band names below are catalogue conventions; width and depth in the existing metadata remain continuous measurements in sculpture units.

| Birth field | Values and measured supply | What a viewer can see |
| --- | --- | --- |
| Form and study | Folded traverse / Dun-sur-Meuse 1,000; Sounding court / Kenan Tepe 1,000; Returned enclosure / Greater Cursus 1,000; Evaluation comb / Bursledon 1,000 | Cropped mapped line, excavated chambers, returning ditch or parallel trial cuts |
| Kenan unit cluster | Area C 242; Area F 254; mound transect 266; western sounding 238 | Named units, their estimated centers and reported side proportions. #3003 comes from Area C. These four selections are authored |
| Traverse crop | 846 distinct start/end pairs across 1,000 traverses from one 168-point trace | Crops can repeat at different orientations and scales. Preserve each pair of vertex indices in source metadata |
| Enclosure section windows | Zero 233; one 255; two 264; three 248 | Transverse openings along the returning walk |
| Comb slots | Three 205; four 197; five 190; six 200; seven 208 | The repeated narrow cuts and their arrangement |
| Stone | Chalk 1,030; grey marl 987; ironstone 990; ochre shale 993 | Underlying cast material |
| Width bands | Below 0.22: 1,266; 0.22 to below 0.27: 1,393; 0.27 and above: 1,341 | Width of the cut |
| Depth bands | Below 0.24: 1,198; 0.24 to below 0.34: 1,563; 0.34 and above: 1,239 | Drop from the local datum |
| Studio fitting | Inking table, film rack, drying rack, type case, 1,000 each | Furniture stays with the architecture in the proposed draw |
| Fitting units | Two 850; three 805; four 807; five 755; six 783 | Number of studio fittings in the existing record |

The relative frequency of the western sounding is 238/1,000 courts or 238/4,000 catalogue editions. Both denominators are useful. Historical scarcity, rarity in this collection and a player's accomplishments describe different things. The source family and form describe the same assignment and should contribute once to any rarity display. The same applies to role, default tool and signature gesture. A shape seed is a reproduction input, so eighteen digits of precision in a depth or a unique seed need no rarity tier.

## What the resident cabinet actually renders

Each craft contains 1,000 SVG birth plates and four inks. The original field portraits survive as studies. For the sale cabinet, all four crafts have their own seeded vector renderers. The same resident can take a brief into different rooms on the Editions bench.

| Craft | Original plate and visible detail | Habit counts, in order Assemblage / Serial / Palimpsest / Dialogue |
| --- | --- | --- |
| Vandal | Peaked mask, wrap coat and flat brush. The form reuses the V1 native study. A canvas patch carries 3–8 stitches | 271 / 235 / 245 / 249 |
| Splicer | Twin reels, split coat and splice jig. The film carries 3–8 perforations, with seeded reel rotation and edge scratches | 247 / 259 / 246 / 248 |
| Billposter | Broad apron, trapezoid hat and paste brush. The poster has 3–8 paper layers and a seeded torn edge | 259 / 245 / 242 / 254 |
| Captionist | Broad mask, folded forearms and three-slot metal instrument. The C2 jersey carries 3–8 type slugs | 249 / 248 / 261 / 242 |

The habit weights one method in the bench rehearsal. Assemblage favors graft, Serial favors sequence, Palimpsest favors overprint, and Dialogue favors exchange. Each craft exhibits all four habits. The actual brief, geometry and recent work can change the chosen method. The project’s separate blind-ballot preferences score visible content after submission. A birth habit is one input to creation; it confers no medal advantage.

Every craft has 1,000 distinct SVG byte strings. This measures the reproducibility of the plates. To evaluate how distinct a collector finds them, compare two unlabeled portraits at marketplace thumbnail size. The marginal count of each ink ranges from 233 to 269 among its craft’s 1,000 births. The [public census](../../field/web/pair-census.mjs) exposes canonical marketplace fields. The [extended census](field-census.json) also breaks each habit and mark count down by craft alongside the actual source clusters and geometry.

## Two different Billposter impressions

The estate-bound proof fixes the earlier v11 bench specimen to make historical rendering reproducible. Its trench plan is byte-identical to archived catalogue 2 trench card #0003. Its resident uses literal seed 3 with bronze ink `#a87639` and three paper layers. SHA-256 of its complete resident SVG is `48d23b5946a3cb9faee4763d21c9bad3dfaaa8b63dcb7546f3d7de6f80bd1a4c`.

The independent cabinet's resident #0003 has seed 55960, ochre ink `#996833`, seven paper layers and the Palimpsest habit. SHA-256 of its complete SVG is `768c113d3877615eba6daac59f6a8655849bc7dd31e1e5f1f9fb8fff065a7041`. The tests pin the historical specimen’s plan, portrait and both ordered attribute arrays and check the two current cabinet reads. The two birth records may share a display number across profiles; identify them by chain, collection, token and renderer profile.

## Proposed post-close reveal for a 4,000-pair sale

1. Freeze the ordered cabinet IDs, renderer bytes or contracts, trait definitions and distributions before opening the sale. Assign sealed slots in mint order. Publish the assignment algorithm, sale close and treatment of unsold slots.
2. After closing entry and irrevocably fixing allocations, obtain a verifiable unpredictable 32-byte result. The included offchain reference shuffles the two existing catalogues independently. Its SHA-256 algorithm differs from the free Pair Press Solidity study’s public fixture draw. `previewPairs` permutes card IDs and reads each resident’s actual birth through `residentBirth(id)`. It preserves the published craft, plate seed, habits and rarity counts.
3. A production verifier must enforce entropy provenance, both frozen catalogue roots and the correspondence between each slot and its two revealed card IDs. Define the delay, failure and partial-sellout policies before accepting payment. A draw displayed in a browser demonstrates the composition without proving fair allocation onchain.
4. Descriptive pair traits can name the two visible features, such as “Billposter / Returned enclosure — paste around the corner.” There are 248 such combinations when reading the same ID in both cabinets. That diagnostic is a bench comparison. Only actual mint assignments establish the paired collection’s counts. Show the final pairing counts after reveal.

## Metadata over an edition's life

| Layer | Suggested fields | How to verify |
| --- | --- | --- |
| Trench birth | Source family and record, crop or named unit cluster, shape seed, cast material, geometry and fitting, paired resident reference | Immutable birth record and renderer version reconstruct the first image |
| Resident birth | Role, initial fit, tool, silhouette, signature gesture, local portrait seed, ink, role-specific marks | Character catalogue and birth plate reproduce the same pixels. Rendered costume options require completed artwork |
| Pairing | Place-card ID, character-card ID and role/form pairing | Recompute the slot from the published randomness and frozen catalogue order |
| Earned record | Round and work identifiers, hanging count, gold medals, surviving fragment edges and contributor credit | Attribute a completed result once by its round/work identity. A fragment survives when a later credited work retains it. Track distinct descendants with parent/entry references |
| Artwork availability | Renderer and recipe digest, dependency set, source of every asset byte | Distinguish a self-contained original SVG from a recipe that also needs externally held meme assets |

Show stable birth attributes under marketplace traits. Put evolving counters, credited people and historical receipts under a separate history or properties object unless the collection explicitly chooses to surface dynamic marketplace traits. A role's algorithmic preference can evolve independently of the birth portrait. The estate-bound profile makes resident control follow ownership of the place. The wallet-bound Pair Press profile keeps the resident in its holder’s wallet. In either profile a previous signed credit retains its contributor.

## Reproduce the counts and art

Run from the repository root with Node 22 or later.

```sh
node nft/traits/census.mjs --summary
node nft/traits/census.mjs --records > field-births.ndjson
node nft/traits/census.mjs --summary --catalogue=1
node --test nft/traits/traits.test.mjs
```

The default CLI emits the [catalogue 3 pigment summary](field-census.json). The [archived catalogue 1 summary](field-census-v1.json) retains its original serialized bytes and its 845 distinct traverse crops. `--catalogue=1` selects those exact historic records and `--catalogue=2` selects the [founding catalogue 2 issue](field-census-v2.json). `--records` streams one JSON row per shared catalogue index, including applicable source indices or unit labels. Optional keys cover their relevant art families. The tests check input artwork parity, all measured counts, unique deck allocation against the published cabinet births. Use `pilotArtwork()` in `artwork.mjs` for the two fixed v11 SVGs and their original attribute arrays. Use `previewPairs(entropyHex)` in `pairing.mjs` for a public, reproducible design rehearsal.
