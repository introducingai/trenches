# The Trenches by Mr G

## Genesis production standard • Founder studies

Founder template revision 2, 8 December 2026. This document reconciles the supplied visual studies for the first four pairs. Use the December 8 parcel amendment in *Trenches Genesis Visual and Technical Standard (2)* and the studio’s 0% photoreal decision. The older identity-board HTML still recommends a 55% photographic face and is an archival reference.

### Amendment, 10 December 2026

Residents are full-bleed busts composed on one shared rig from a traced parts library (`residents/rig/`), per the Resident Trait System v1. Parts may be traced from palette-locked AI targets through `residents/rig/trace.py`; raw AI rasters never ship. The catalogue plate, with its trace window and colophon, becomes the card in the reader and storefront. The full-body founder plates below are archival once the busts are approved.

### The hand behind the work

Build every token image from flat sheets with hard cuts. A mask belongs to the face, a tool fits the hand and a cut in the ground reveals the material beneath it. Silhouette comes first at wallet size. Keep the photoreal raster Captionist #0744 readable as archival revision 0. Carry its slit eyes, beak and head mirror into the new work through shape.

| Element | Treatment |
| --- | --- |
| Stock and inks | Palette v2 (locked 9 Dec 2026 by Mr G from the Gemini studies; `palette.json` is the source of truth): bone `#F3E7D2`, sand `#CCB8A0`, ink `#231A23`, plum `#3B2C3F`, navy `#2B425F`, mint `#70C78D`, mustard `#CC893B`, terracotta `#BE4E29`, rust `#933621`, signal `#F24723`. Signal is the one subject accent outside the trace window; terracotta is a body colour. Mustard replaces v1 ochre and mint replaces v1 verdigris. |
| Surface and depth | Flat filled polygons and overlapping sheets. Use one shared fine grain across the catalogue. Preserve clean edges at 64 px. Keep gradients, airbrush, photographs, photoreal renders and per-edition distress out of token imagery. |
| Frame | One stepped aperture, fixed inset top and bottom rules, and a legible colophon. On portraits and plates, give the aperture roughly an eighth of the image. The signal line inside the trace window is a shared frame element and is exempt from the one-accent count. Count both the window line and the subject accent toward the approximate 8% total signal-area limit. Console’s brush tip is its subject accent. |
| Evidence | The window on a Resident or Trench shows its own carrier trace in signal on ink. Use the colophon for edition, lineage and craft or room family, verified depth, signed revision and credit. Add one stepped tick per adopted improvement. Studies carry a study label. Use the shared Archivo outlines for every visible colophon glyph, including accented letters in proper names. Pin the glyph atlas and its licence with the renderer. Include a plain-text accessible title and description in the SVG. |
| Three registers | Give the portrait quiet space around a strong gesture. Let the trench plate explain the shape and section of its ground. Reserve torn overlays, large signal fields and visual jokes for the winning Print on the wall. |

For the founder studies, reserve Resident verdigris for exposed Assembly hardware. This resolves the inherited palette table’s skin suggestion in favour of its specific Resident rule. Retain historical material names and pigments in provenance even when a plate uses the new house inks.

### Four founder pairs

| Resident | Lineage and craft | What should read at 64 px |
| --- | --- | --- |
| Dr. Graft | Contour • Vandal | Forward lean, with thread pulled from the needle into the stitched shoulder. |
| Console | Contour • Captionist | Upright mask and brush held at shoulder height. A stitched seam and clapper patch reward a closer look. Begin with Captionist #0744 and Trench #3132. |
| Avózinha | Assembly • Billposter | A body bent beneath the posting surface, with brush and paste bucket carried against it. |
| Lobo | Assembly • Splicer | Two fingers hold a taut strip of negative. One loop returns to the bench. |

Cut a Contour silhouette from one main sheet. Build an Assembly from three to seven visibly joined parts. The two eye slits, an optional flat head mirror and the repeated stepped frame create kinship across different faces. Later practices appear in the colophon and Prints. Select three further catalogue plans to represent the remaining room families, recording each pairing as a study until its evidence supports a stronger claim.

### Founder parcel studies

Trench #3132 is a **Returned enclosure** in catalogue v3. Its generated plan has a 168-point path, an eight-vertex outer boundary, two section windows and one slot. The geometry is the catalogue’s compressed interpretation of the Greater Cursus at Durrington. Its dimensions describe the edition. The archaeological source informs the design. [Historic England report 103/2011](https://historicengland.org.uk/research/results/reports/103-2011)

Use one fixed isometric angle for this study. Pull back to see the whole path and the parcel edges, then move in on its return or section. Use the same footprint in every crop. Distinguish the two geometric section windows from the plate’s single **graphic** aperture. Keep the birth wall clear. A station may be an interpretive signal notch if identified as such. Leave the concept sheet’s door, loose rubble and stair flight out of this edition. Reserve those elements for plans with evidence for them.

On the interactive study, letters can identify floor, soil and outer bands. Montage compares scales. Interlace weaves them through alternate rows. Keep a stationary, readable view and an accessible way to disable motion. The mineral bands in a study are a material treatment. A signed plate may label a Strata depth only when the protocol record establishes it.

Trench #0043 is the second family study, an **Evaluation comb** from catalogue v3. Its five sampling slots make a different silhouette from the returned enclosure. The Bursledon report informs the family’s sampling method. The slot arrangement and connecting aisle are a composition for this edition. Its catalogue cast slot is `avo`, the Billposter. The founder plate and parcel can be studied together without asserting a minted pair. [Bursledon evaluation record](https://archaeologydataservice.ac.uk/library/browse/issue.xhtml?recordId=1223548&recordType=GreyLitSeries)

### Source, size and release

| Item | Founder target | Evidence to preserve |
| --- | --- | --- |
| Trench | At most 512 bytes of per-edition parameters with a shared generator. | #3132’s original 5,613-byte plan SVG rebuilds from a 467-byte reference recipe and 23,992 bytes of shared catalogue source. Those figures cover the v3 plan. For the square plate, the per-edition recipe and shared renderer must reproduce both the canonical SVG and its 512-point trace. Include every edition-specific input in the byte count. Report the size of the shared generator, sources and glyph atlas separately. |
| Resident | At most 8,192 bytes per edition, including its 512-point integer XY table and references to shared parts. | The archival #0744 SVG is 96,211 bytes and contains five embedded WebP layers. Measure the complete new vector recipe on each founder. |
| Carrier | Generate the WAV deterministically from the documented table and identity envelope. | Allocate points first to distinctive silhouettes, masks, gestures and props. Outline broad features and minimise travel strokes. Independently rebuild and compare the complete WAV byte for byte. |

The canonical image is the exact UTF-8 byte stream of the standalone SVG generated from the revision’s inputs. Record its SHA-256, the byte count and the pinned generator in the manifest. The thumbnail is a derivative and may have its own integrity digest. A clean rebuild must reproduce the SVG bytes and integer trace without a browser, installed fonts, a network connection or a pre-rendered image. Rasterizers may differ in antialiasing while reading the same SVG. Shared assets contain reusable rules and glyphs. Any stored path, lookup table, seed override or special case unique to an edition is counted in that edition’s budget.

Keep the release manifest’s edition ID separate from the onchain token ID. Bind chain, contract, token ID, kind, revision, source credit, generator hash, SVG hash, trace-table hash, WAV hash and metadata hash under the release policy. Specify the exact metadata bytes to hash and keep that digest in the outer receipt. The earliest pair replay carries local chain 31337. Later #3132 and #0744 proposal carriers reference their respective historical token #1 contracts on Robinhood testnet 46630. The historical mint fixes an earlier artwork. Each proposed revision has a separate unsigned manifest. Name founders without an assigned catalogue ID by their established design key. Where there is no verified mint for a design, publish a design-only carrier with its identity explicitly unbound. Include the shared renderer and all referenced inputs in the chain record before claiming that a contract alone can rebuild the plate.

A winning Print is an exhibited Strata layer on the Trench wall. Credit its maker, round, origin and accepted revision. Record source and licence for every found asset before inclusion. Keep the release status (for example, Recorded or Witnessed) consistent with the actual proof.

### Proposed problem-book entries

| Round | Work accepted for review |
| --- | --- |
| A-03 • Genesis bytes | An exact rebuild of the frozen 8,000-design reference set, including the reader and shared assets in the size accounting. |
| A-04 • Trace legibility | A 512-point allocation that improves recognition on held-out readers, with shuffled anonymous choices and a recorded identifying cue. |
| B-02 • Print issuance | Lower measured issuance cost while preserving the wall cap, authorisation and rejection tests. |
| C-02 • Catalogue release | A versioned ML-DSA-65 catalogue release checked by two independent verifiers, including changed-artwork and changed-trace rejection cases. |

### Before the catalogue freeze

Review all four pairs at 64 px, at display size and as a drawing played from the WAV. Check the smallest cuts, palette, gesture, genealogy of the plan and source rights. Confirm byte counts and hash agreement with an independent rebuild. Then run automatic checks over all 8,000 designs and a human “same hand” review of a random hundred. Preserve prior revisions and publish the signed manifest when those checks pass. Founder ownership, final swatches, final camera choice and release adoption remain studio decisions.
