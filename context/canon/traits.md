<!-- Exported 15 Dec 2026 (doc rev 32) from the Claude Doc "Resident Trait System v1"
(https://claude.ai/artifact/CJ335Tg2qb9uTJ5BSQ86tY). The doc is the source: edit it there and export again.
Its last section, "Amendments since 10 Dec", wins over the text above it. -->

# Resident Trait System v1 — The Trenches Genesis

Dec 10, 2026 · @Zeca

## Summary

Every Resident is a masked bust built on one shared body rig, so any garment fits any kin below the neck. Only headgear and masks can clash with a head, and those clashes are settled by tags and a rendered compatibility matrix, never by hand.

- **Kin** (the head) is the species. Eight kin, taken from the Primordial heads.
- **Lineage** decides how clothes are made: Contour wears single-sheet garments, Assembly wears built garments.
- **Craft** decides the tool, the hand pose and where the one signal accent sits.
- **The paired Trench** decides the linework in the disc and the colourway, so a pair reads as one set.
- The generator draws traits in a fixed order with compatibility filters, from a committed seed, and the result is sealed before the sale. drand still decides who gets which pair.

Decisions, taken 10 Dec (Mr G delegated them):

- **Kin names are neutral:** Anvil, Crest, Fan, Dome, Heart, Cowl, Spire, Hook. The Primordial names stay in the lore as the first of each kin.
- **The token image is the PFP bust, full bleed.** The catalogue plate (trace window, colophon) becomes the card in the reader and storefront.
- **Birth art is composed on chain** from a stored parts library and an 8-byte genome.
- **Trench and Resident stay drawn separately;** the renderer reads the paired Trench at `tokenURI` time.
- **Rarity is tiered:** two scarce kin, item tiers, a chaos layer and 24 hand-made Specials (see Backgrounds, textures and overlays).

## Art source: traced Gemini parts

The parts are traced from Gemini drawings made on the rig template, because hand-cut parts came out far plainer than the targets. A test trace of Dr. Graft from the palette-locked target matches it closely. With island removal, simplification and relative coordinates (\`residents/rig/trace.py\`) it weighs 23 KB with the disc lines and 17 KB for the figure alone, down from 130 KB.

1. **Gemini draws part sheets on** a clean bone ground, matching the founders sheet for style and scale, one part family per sheet. No guide lines go into the prompt image; the tracer moves and scales each part so the eye midpoint lands on the eye line and the neck on the socket: bare kin heads, masks in flat and beaked versions, garments on a plain figure, collars, tools in hand, headgear per crown class, chaos pieces.
2. **Snap to the ten inks, then vectorize:** one even-odd path per ink, integer coordinates.
3. **Separate onto the rig** and recolour garments by role: terracotta becomes the body ink, rust the trim, mustard the inner layer.
4. **Run the same checks:** zones, visible eyes, one signal, palette, 64 px kin.

The parts library is an estimated 250–400 KB, stored once. A composed Resident stays under 24 KB of SVG so wallets render it quickly.

This changes rule 5 in `AGENTS.md`, which says AI images never ship. Proposed rule: an AI target may become a part only after it is snapped to the palette, traced, separated onto the rig and passes every check, with its prompt archived beside the source. **Approved by Mr G on 10 Dec; now rule 5 in AGENTS.md.**

## Rules added after Gemini's review (10 Dec)

1. **Crown against field.** Ink and plum, and terracotta and rust, count as low-contrast pairs. A dark-crowned kin (Crest, Cowl, Hook) on the night field keeps its disc or gets a mint misregistration rim; the matrix checks crown against field.
2. **Genome is 8 bytes in total,** bit-packed, chaos layer included (about 58–62 bits). The bit layout is locked before the generator.
3. **Quotas cover all 4,000,** founders and Specials included: six kin at 560 and Spire and Hook at 320.
4. **Texture patterns are namespaced** with the token id. The palette check allows `fill="url(#id)"` only for a pattern declared in the same SVG, and checks every ink inside it.
5. **Eye-adjacent overprints** (redaction bar, scribble halo) anchor to each kin's eye line in `rig.json`.
6. **The genome stores the type** of a Trench-dependent field or overprint. The renderer draws the home Trench's contours or bed and the drand round number at `tokenURI` time.
7. **Text in chaos pieces is outlined paths** (Archivo), never `<text>`, so no wallet substitutes a font.
8. **The standard and `AGENTS.md` are updated** in the same pull request as the first traced parts.

## Axes

A Resident has four birth axes and one earned axis. Kin is new; lineage, craft and practice keep the meanings from the lineage spec of 30 Nov.

| Axis | Decides | Values | Fixed |
| --- | --- | --- | --- |
| Kin | Head, crown, skin, face class | 8 kin, about 500 each | Birth |
| Lineage | How garments are made | Contour (one cut: robes, wraps, cowls), Assembly (built: coats, straps, rivets, buckles) | Birth, follows craft |
| Craft | Tool, hand pose, accent slot, voice | Vandal, Captionist (Contour); Billposter, Splicer (Assembly); 1,000 each | Birth |
| Founder | The craft's ancestor named in metadata | Dr. Graft (Vandal), Console (Captionist), Avózinha (Billposter), Lobo (Splicer) | Birth |
| Practice | Earned behaviour: Archivist, Distiller, Fryer, Dramaturge, Trickster | Shown later as a patch or mark in a revision | Earned |

The four founders are 1/1s drawn by hand on the same rig. Their kin: Console = Anvil, Graft = Crest, Avózinha = Fan, Lobo = Dome. Heart, Cowl, Spire and Hook appear only in the open edition.

Two changes to the current targets follow from lineage:

- Avózinha is Assembly, so her draped cloak becomes a built garment with straps and rivets.
- Craft keeps 25% each, because game fairness depends on it. Birth traits give no game advantage.

## The rig

All Residents share one bust canvas and one body below the neck, so a garment is drawn once and fits all eight kin. Kin differ only above the neck socket.

The rig, on the 256-unit cut grid:

| Anchor | What attaches | Notes |
| --- | --- | --- |
| Disc | Background disc, centre (128, 112), radius 92 | Always ink; linework from the paired Trench |
| Shoulder line | Garment body, sleeves | One line for every kin |
| Neck socket | Bottom of the head part; top of the collar | Two widths: slender, broad |
| Collar socket | Collar or inner layer | Covers the joint between head and garment |
| Hand socket | Hand plus tool, lower right | Same position for every craft |
| Head box | Head, crown, mask, headgear | Each kin declares its crown and face class |

Three rules keep it clean:

1. **Every collar is drawn for both neck widths.** A collar with one width does not ship.
2. **The collar always overlaps the neck socket**, so no gap shows between a slender neck and a wide garment.
3. **Heads never reach below the collar socket, and garments never reach above it.** A part that crosses its zone fails the matrix check.

## Fit rules above the neck

Only headgear and masks can clash with a head. Each kin declares three classes, and each item declares which classes it supports.

| Kin | Crown | Face | Neck | From |
| --- | --- | --- | --- | --- |
| Anvil | Wide | Flat | Broad | Console target |
| Crest | Swept | Beaked | Slender | Graft target |
| Fan | Tall | Flat | Slender | Avózinha target |
| Dome | Tall | Flat | Slender | Lobo target |
| Heart | Wide | Flat | Slender | Grafter Primordial |
| Cowl | Covered | Beaked | Broad | Distiller Primordial |
| Spire | Tall | Beaked | Slender | Dramaturge Primordial |
| Hook | Swept | Beaked | Slender | Trickster Primordial |

How items resolve:

| Item family | Wide | Tall | Swept | Covered |
| --- | --- | --- | --- | --- |
| Hood | Excluded | Hood-down variant on the shoulders | Hood with crest slit | Excluded (already hooded) |
| Strap items (head mirror, goggles, band) | Long strap | Strap below the crown | Angled strap | Excluded |
| Cap or brim | Excluded | Excluded | Allowed | Excluded |
| Ear and side pieces | Allowed | Allowed | Allowed | Excluded |

Masks follow the face class. Each mask is drawn flat and, where possible, beaked. A mask with no beaked drawing is excluded for beaked kin.

The rules:

1. **Filter, then draw.** Incompatible items are removed before the weighted draw. Nothing is rerolled after a clash, and nothing is hidden by painting over it.
2. **Substitution only by an authored variant.** "Hood" on a Tall kin is the hood-down drawing, under the same trait name.
3. **An item ships only with a drawing for every class it claims.** Missing a variant means the tag is removed, not faked.
4. **None is a real value** with its own weight, so every kin can draw an empty slot.
5. **Rarity is reported per kin.** Because filters shrink each kin's pool, the generator publishes every trait's share inside each kin, not just overall.

**The compatibility matrix is rendered, not asserted.** CI renders every kin with every above-neck variant (about 8 × 40 = 320 images). Each must pass three checks: parts stay in their zones, both eyes stay visible, and the kin's silhouette still reads at 64 px. The table above is generated from those tags, so it cannot drift from the art.

## Trait branches and layer order

A Resident is sixteen layers drawn back to front. Each layer is one trait or is fixed.

1. Field: the background behind the disc (chaos layer)
2. Disc and its linework (from the paired Trench)
3. Garment body (lineage pool)
4. Garment overlay: sash, harness, straps (lineage pool)
5. Neck (kin, slender or broad)
6. Collar or inner layer
7. Head and skin pattern (kin)
8. Markings: stitches, seams, scars
9. Mask (face class)
10. Headgear (crown class)
11. Hand and tool (craft)
12. Overprint: marks over the bust (chaos layer)
13. Texture: grain over the whole image (chaos layer)
14. Sticker: a small corner piece (chaos layer)
15. Wear: torn corner, pin holes, fold (chaos layer)
16. Earned marks (revisions only, never at birth)

The branches and first-pass sizes:

| Trait | Pool | Values | Depends on |
| --- | --- | --- | --- |
| Kin | All | 8 | Nothing |
| Skin | Per kin | 4 per kin (plain, split, patched, speckled) | Kin |
| Craft | All | 4 | Nothing (quota 1,000 each) |
| Garment | Per lineage | 8 Contour, 8 Assembly | Craft, through lineage |
| Overlay | Per lineage | 5 each, plus none | Garment |
| Collar | All | 6, each in both neck widths | Neck |
| Markings | All | 5, plus none | Kin (placed on the kin's head map) |
| Mask | Per face class | 10 flat, about 8 beaked | Kin |
| Headgear | Per crown class | 8, plus none | Kin |
| Tool | Per craft | 4 each (Vandal: blade, needle, scalpel, stitch hook; Captionist: brush, stamp, quill, type stick; Billposter: paste pot, spatula, roller, poster roll; Splicer: film loop, reel, splicer, tape) | Craft |
| Disc linework | Per Trench family | 4 families, 3 variants each | Paired Trench |
| Colourway | Per Trench bed | 4 beds, 3 colourways each | Paired Trench |

These sizes give millions of combinations, far above 4,000, so the uniqueness check rarely fires. The one signal accent always sits on the craft's own slot: the Vandal's mask slash, the Captionist's brush tip, the Billposter's seal band, the Splicer's splice tab.

## Backgrounds, textures and overlays

Uniqueness comes from a chaos layer of five slots drawn independently of the character: field, overprint, texture, sticker and wear. Every piece is cut paper in the ten v2 inks and drawn for the Trenches world, so the collage reads as one hand rather than a pile of found images.

What we take from collage PFP collections like Remilio: layered maximalism, a background that sets the mood, marks that sit over the character, a small companion in the corner, and grain. What we leave out: brands, cartoon characters, emoji, real people and photo backgrounds. Those belong to others, can get the collection delisted, and break the cut-paper lock.

| Slot | First-pass values | Chance of none |
| --- | --- | --- |
| Field | Plain stock (bone, sand), poster wall of torn bills, survey map of the home Trench's contours, strata section in the home bed, sky band with a sun disc, Cut Room wall of hung prints, drand dot field, radiating flare bands, field catalogue page, night field with mint stars; each in 2–3 ink variants | 0% (plain stock is common) |
| Disc variant | Solid, ring, broken ring, no disc (the bust stands on the field) | No disc is rare, about 3% |
| Overprint | Misregistration (offset outline in a second ink), paste stain, torn poster strip, survey stamp with the drand round number, tape strips, paint splatter in terracotta or rust, redaction bar, scribble halo, caption strip with a Cut Room line | 40% |
| Texture | Paper stipple, halftone dots, hatching, woodgrain, crease lines, riso speckle | 35% |
| Sticker | Home Trench seal, an original tiny companion (mole, crow, survey dog), founder emblem, round badge, meme fragment from the wall | 60% |
| Wear | Torn corner, pin holes, fold line, worn edge | 50% |

Rules for the chaos layer:

1. **Flat inks only.** Textures are small tiles repeated with an SVG `<pattern>` filled with palette inks. The palette check will allow `<pattern>` and still reject opacity, gradients, filters, masks and images.
2. **The face survives.** An overprint may cross the mask but never both eyes, and the kin must still read at 64 px. The compatibility matrix renders every overprint over every kin.
3. **Signal stays single.** Fields and overprints never use signal; splatter is terracotta or rust.
4. **A density cap:** at most two overprints and one sticker per piece.
5. **Weights by slot,** reported in the rarity report like every other trait.
6. **Earned chaos.** When a Resident's print wins in the Cut Room, a revision can add a winning-print strip or stamp. Pieces get louder through play, and the birth image stays revision 0.

Cost: each piece is about 0.3–2 KB of parts, so roughly 60 pieces add 60–100 KB to the library once. The genome grows by about 3 bytes.

The **Specials** tier is 24 hand-made pieces (six per craft) with fields and overprints that appear nowhere else. They are drawn on the same rig and pass the same checks.

## Colour rules in palette v2

Colour comes from three places: the kin sets the skin, the paired Trench's bed sets the garments, and the craft sets the one signal accent. Inks are the ten in `palette.json`.

| Bed (from the Trench) | Colourway A | Colourway B | Colourway C |
| --- | --- | --- | --- |
| Chalk | Sand body, mint trim | Bone body, navy trim | Sand body, terracotta trim |
| Ironstone | Terracotta body, mustard inner | Rust body, sand inner | Terracotta body, navy trim |
| Grey marl | Navy body, mint trim | Plum body, mustard inner | Navy body, terracotta trim |
| Ochre shale | Mustard body, terracotta trim | Mustard body, plum inner | Mustard body, mint trim |

Rules the generator and CI enforce:

1. **The disc is always ink.** Its linework uses one or two of mint, mustard, navy or terracotta, never signal.
2. **Skin inks are fixed per kin and skin pattern.** For example, Anvil keeps its terracotta ears and Fan its mint crown.
3. **No two touching layers share an ink.** Garment body differs from the skin's main ink, and the mask differs from the face.
4. **Exactly one signal element, on the craft's slot.** Terracotta never touches signal directly; a bone or ink edge separates them, because the two are close.
5. **The existing palette check still applies:** only the ten inks, no translucency, signal at most 8% of the image.

## Pairing with the Trench

The Resident carries its Trench in two places: the disc linework comes from the Trench's family, and the colourway from its bed. The Trench block shows the same bed as rock bands, so the two images read as a set.

| Trench family | Disc linework |
| --- | --- |
| Returned enclosure | Nested squares |
| Evaluation comb | Parallel tines and ticks |
| Folded traverse | Fractured zigzag vectors |
| Sounding court | Concentric rings and orbits |

The founders follow the same rule. Graft (#0009, traverse) and Lobo (#0006, court) already match Gemini's targets. Console (#3132, enclosure) and Avózinha (#0043, comb) have their disc linework swapped: Console gets nested squares, Avózinha gets tines.

**The current mint draws the Trench and the Resident separately.** The testnet rehearsal paired Trench 3132 with Resident 3 at reveal. Chosen: compose on chain. The fixed-pair option stays as the fallback if the renderer slips:

- **Compose on chain (recommended).** The renderer reads the paired Trench at `tokenURI` time, so the disc and colourway follow whatever drand decided. Nothing has to be fixed before the reveal.
- **Fix pairs at seal time.** With sealed PNGs, the art must exist before the reveal, so the mint shuffles pairs instead of halves: Resident *i* always comes with Trench *i*. drand still decides which seat gets which pair, so fairness is unchanged.

## Randomizer and rarity

The generator is a deterministic script: the same seed always gives the same 3,996 Residents, and the four founders are drawn by hand. Its output is one 8-byte genome per Resident, sealed before the sale.

1. **Commit a seed.** The studio publishes the seed's hash before the sale; the catalogue seal commits every genome.
2. **Craft by quota.** Exactly 1,000 per craft (999 plus the founder), dealt by shuffle rather than drawn, so the game's balance is exact.
3. **Lineage follows craft.**
4. **Kin by quota** from the rarity table.
5. **Draw the rest in layer order:** skin, garment, overlay, collar, markings, mask (filtered by face class), headgear (filtered by crown class), tool. Each draw is weighted and uses only the items that fit. Then the chaos layer: field, disc variant, overprints, texture, sticker, wear, under the density cap.
6. **Check uniqueness.** If a visible trait set repeats, that Resident is drawn again with the next counter value.
7. **Leave pairing traits open.** Disc linework and colourway come from the paired Trench, at render time or from the fixed pair.
8. **Publish a rarity report:** every trait's count overall and inside each kin.

Proposed rarity:

| Trait | Tiers |
| --- | --- |
| Kin | Six kin at 560 each; Spire and Hook scarce at 320 each (all 4,000 counted) |
| Items (garment, mask, headgear, markings, overlay) | Common 60%, uncommon 30%, rare 10% within each pool |
| Tool, collar, skin | Flat |
| Craft | Flat by quota (game fairness) |

No birth trait affects play. Rarity is visual only, as the lineage spec already requires.

## Metadata

The Resident's `tokenURI` stays a data URI built on chain, with these attributes in OpenSea's format. Birth traits come from the genome and the pair; earned traits come from the revision book and the game record.

| Attribute | Source | Example |
| --- | --- | --- |
| Kin | Genome | Crest |
| Skin | Genome | Patched |
| Lineage | Craft | Contour |
| Craft | Genome | Vandal |
| Founder | Craft | Dr. Graft |
| Garment | Genome | Split robe |
| Overlay | Genome | Sash |
| Collar | Genome | Wrap collar |
| Markings | Genome | Brow stitches |
| Mask | Genome | Stitched plate |
| Headgear | Genome | None |
| Tool | Genome | Scalpel |
| Disc | Paired Trench family | Fractured |
| Colourway | Paired Trench bed | Ironstone A |
| Home Trench | Pair | #0009 |
| Field | Genome | Poster wall |
| Overprint | Genome | Survey stamp, Tape |
| Texture, Sticker, Wear | Genome | Halftone, Crow, Pin holes |
| Special | Catalogue | Only on the 24 Specials |
| Practices | Earned | Archivist |
| Revision | Revision book | 0 |

Trait names live in one name table stored with the parts, so the contract stores numbers, not strings, per token.

## Fit with the Strata protocol and what changes

The trait system is the genome-plus-grammar design the lineage and carrier specs already called for, with a parts grammar instead of a bent spine. The sale, drand draw, token-bound desk, mandates and revision book stay as rehearsed on testnet.

| Area | Now | Changes to |
| --- | --- | --- |
| Token image | Catalogue plate with trace window and colophon | PFP bust, full bleed. The plate becomes the card in the reader and storefront, drawn from the same data |
| Birth storage | Sealed 16-colour PNGs, about 30 KB each | Traced parts stored on chain once (estimate 250–400 KB) plus an 8-byte genome per Resident; a renderer composes the SVG |
| Pairing | Trench and Resident drawn separately | Renderer reads the paired Trench (or one shuffle of fixed pairs, if PNGs stay) |
| Trace and carrier | Hand-cut founder traces | Founders keep hand traces. Descendants trace their bust silhouette (head, crown, headgear, shoulders) from the composed parts; the grammar digest is pinned as in the CSC4 spec |
| Resident budget | Recipe at most 8,192 B | Founders are composed from library parts like everyone else, so the 8,192 B recipe budget retires. New cap: 24 KB for any composed Resident SVG |
| Revisions | Birth image is revision 0 | Unchanged. Earned marks and the agent's practice fields (like the SVG gallery study) arrive as revisions |
| Mint contract | Press renders PNG pages | A separate ResidentRenderer contract, called by the press, keeps the press under its size limit |
| Checks | Inventory, rebuild, readers, palette | Plus the compatibility matrix, uniqueness, rarity report and 64 px distinctness test |
| Founders | Full-body cut plates | Redrawn as busts on the rig; the full-body plates move to the archive |

One locked rule changes: the trace window leaves the token image and lives on the card. The other locks hold: cut paper with no photoreal images, catalogue v3 for Trenches, one camera at two scales for Trenches, and four founder pairs frozen before launch.

On-chain composing costs far less gas than 4,000 Resident PNGs, and an SVG data URI shows on OpenSea and in wallets. It adds one contract to the audit.

## Build plan and checks

The founders come first, because drawing them on the rig proves the rig before 3,996 more Residents depend on it.

1. **Decide** the five open items in the summary.
2. **Archive the Gemini targets** with their prompts under `archive/targets/` (Gemini has offered this PR).
3. **Define the rig and part format:** anchors, zones and class tags added to the cut format, in `residents/rig.json` and `residents/parts/`.
4. **Redraw the four founders as busts on the rig.** This replaces the full-body plates, including Lobo in PR #41.
5. **Add the compatibility matrix to CI** (`qa/compat.py`): zones, visible eyes, 64 px silhouette per kin.
6. **Author the remaining parts:** four more kin, garments for both lineages, masks, headgear, tools.
7. **Write the generator** (`residents/generate.py`) with quotas, filters, uniqueness and the rarity report.
8. **Run the distinctness tests:** silhouette overlap at 64 px and a blind "which kin, which craft?" check.
9. **Build the ResidentRenderer contract** with tests, then repeat the testnet rehearsal with composed Residents.
10. **Seal** the catalogue.

Gemini's review of PR #42 adds three clean-ups: read the ink from `palette.json` in `type/colophon.mjs`, retire the duplicate `o` and `v` ink letters once the founders are redrawn, and drop Console's hard-coded colours with its old plate.

## Amendments since 10 Dec

Where this section and the text above differ, this section wins. Each row comes from `context/DECISIONS.md` or from the rig as merged into `genesis/production-kit`.

| Date | Amendment | Where |
| --- | --- | --- |
| 15 Dec | Open-edition Residents face right; frontal compositions are reserved for a new tier of bespoke Legendaries. Codex leads the redesign. The Primordial art direction stays separate; the Malokera decisions and English metadata stand. The rig, fit and layer sections above describe the frontal rig. | DECISIONS |
| 15 Dec | Genome: 8 bytes as one mixed-radix number. Ore stores none, crown or disc (its gem comes from the paired bed); Chimera is a skin code naming the donor kin; Legendaries take values above the generated range. Replaces the bit-packed layout and the 13 Dec "one trait-code byte each". | proposals/genome.md |
| 15 Dec | Trench visual target is the inhabited listening landscape. Catalogue v3's archaeological geometry and legacy output are preserved; one fixed camera at two scales; `parcels/render.py` stays the only Trench renderer. This replaces "catalogue v3 for Trenches" in the Strata section. Disc linework by Trench family is unchanged | DECISIONS, LOCKED, `context/listening-coast.md` |
| 15 Dec | Overlays: four per lineage. Contour: sash, cord wrap, shoulder drape, rope collar. Assembly: straps, bandolier, rivet yoke, chest strap. Pinned panel and harness dropped. Redrawn at bust framing (T-010b) | ledger, T-010b |
| 15 Dec | Masks fit the wearer: each mask scales about the eyes by wearer eye gap / the gap it was traced for (`rig.json` `fitGap`, 46 unless listed); height stops at the head line | DECISIONS, `compose.py` |
| 15 Dec | Traced heads must be solid: Fan, Dome, Spire and Hook import with `--hull`. Spire and Hook have bone faces, as drawn; no kin sets `faceInk` once #90 merges | #90 (review T-030) |
| 14 Dec | No mask covers half the face or half the mouth. Stitched is the full-face Sheet 2b plate | DECISIONS |
| 14 Dec | Each kin's face ink (`faceInk`, else skin) picks the mask roles and is checked against the rendered mouth zone | `qa/compat.py` |
| 13 Dec | Founder Avózinha is named Vozinha. All trait and part names are in English | DECISIONS |
| 13 Dec | Item pools draw common 60%, uncommon 30%, rare 9%, legendary 1% (replaces 60/30/10) | DECISIONS |
| 13 Dec | Each craft gets a fifth tool from the street trades: pole roller, liner brush, bucket brush, burned disc | DECISIONS |
| 13 Dec | Ore and Chimera skin are rare skin traits, one trait-code byte each | DECISIONS |
| 13 Dec | The caramel street dog replaces the survey dog as a sticker companion | DECISIONS |
| 13 Dec | Trait inspiration pass adopted: pushed-up shades, rooftop dish, tooth grill, toothpick and bandana join the pools | `proposals/trait-inspiration-malokera.md` |

### The rig as built

These values in `residents/rig/rig.json` replace the rig and fit tables above.

- Disc: centre (128, 112), radius 108.
- Zones: head parts end at y 194; a traced head with its neck ends at y 240; garments start at y 168; the hand zone starts at x 144, y 120.
- Traced heads include their neck and draw in the neck's place, before the collar.
- Eye gap: Anvil 56, Heart 54, the other six 46.

| Kin | Crown | Face | Neck | Skin |
| --- | --- | --- | --- | --- |
| Anvil | Wide | Flat | Broad | Bone |
| Crest | Swept | Beaked | Slender | Ink |
| Fan | Tall | Flat | Slender | Bone |
| Dome | Tall | Flat | Slender | Bone |
| Heart | Wide | Flat | Slender | Bone |
| Cowl | None (hood) | Flat | Broad | Plum |
| Spire | Tall | Flat | Slender | Bone |
| Hook | Swept | Flat | Slender | Bone |

Only Crest takes beaked masks. Built so far: 8 kin heads, 12 mask parts (6 designs), 7 headgear parts, 8 Contour garments, 4 collars, 2 overlays and 4 tools. Assembly garments are in review (#74); collars and overlays are being redrawn (T-010b).
