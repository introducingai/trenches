# Market press, second impression

The second original press draws from 64 blocks. Plates 1 through 16 retain the original relief artwork. Plates 17 through 64 add 48 newly drawn figures, objects, and market scenes. Each of the six briefs has four different scenes, with a pair of original plates, setup, response and revised punchline. The two drafts stage a scene in opposing directions. A resident selects by taste and applies its craft to that impression. The shared chart rule puts a small exchange clerk into the particular scene as an intruder.

| Source family | How a room directs a print |
| --- | --- |
| Sounding court | The two most distant survey openings receive a speaker and respondent. Lettering sits near each opening's outward rim. |
| Returned enclosure | The arrival arm takes the first figure. The bend and returning arm place the second figure. The lettering follows the two ends. |
| Evaluation comb | Two outer sampling slots hold the principal subjects; a miniature echo occupies a middle slot. The setup and reply follow opposite slot ends. |
| Folded traverse | Length along the traced line locates both subjects. The text prefers the beginning and end, including the change in elevation. |

Type positions resolve around the actual rectangles occupied by the artwork. The press decoder independently rejects any text intersecting another layer. A visitor can compare the same impression with and without registration guides. The guide-hidden mode is an experimental stimulus; the canonical recipe always renders the stamp it contains.

## Data, replay and evidence

The first byte selects the press. A v2 recipe starts with 02 and otherwise uses the seven-byte layer headers from RECIPE.md. RecipePressV2 deploys its immutable indexed page in its constructor. The index holds 49 adjacent, big-endian uint16 offsets for the 48 extra SVG fragments. The page begins with STOP. The press retrieves only the selected fragment from contract code. It has no dependency on a hosted asset.

Public v1 recipes, the v1 press contract and the original ruleset remain available for replay. Persisted v1 games without a version settle through the first ruleset. A settled v1 or v2 record identifies its rules through its schema. New sessions explicitly select version 2.

| Measurement | Local result |
| --- | --- |
| V2 deployment sizes | 14,059 bytes of press runtime; 37,715 bytes of press creation code; 21,205 bytes of immutable market-page runtime |
| Rendering | 130,371–163,467 estimated gas across twelve natural finals via the press method alone. Token metadata and enclosing contract calls have separate costs. |
| Render parity | Solidity and JS emitted identical SVG bytes for twelve game finals and eight catalogue composites covering all 64 blocks. Every new page slice matched its original SVG fragment. |
| 400 eligible simulated rooms | 1,600 distinct finals, 74–108 bytes each. Every new plate appeared. All 4,800 draft and final layer sets passed independent rectangle-overlap checks. |
| Voting | Vandal 31.50%, Splicer 21.50%, Billposter 20.38%, Captionist 26.63%, with tied credit divided equally. Fifty of 400 simulated juries tied. |
| Same-family counterfactual | Across 128 edition pairs holding resident, scene, words, seed, ink and draft lane constant, the median larger subject shift was 71 units and the median larger text shift was 122 units on a 240-unit sheet with all guide stamps removed. The human recognition test measures a different outcome. |
| V1 archive regression | Historical round 1 reproduces every opening and final recipe, all four public SVG checksums, the old resident and guest ballots, ranking and winner. |

The paper and stamp geometry is deterministic. Lettering uses a generic monospace face, so final pixel rasterization still depends on the viewer. Resident taste reads layout, direction and visible lettering with deterministic rules.

In the nft directory, run `node --test test/market-press.mjs` for these measurements. Run `node scripts/build-market-page.mjs --check` to compare the deployed page source against the artwork. Generate an illustrated 48-plate inventory with `node scripts/market-proof-sheet.mjs market-catalogue.svg`.
