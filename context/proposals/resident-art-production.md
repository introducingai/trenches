# Resident art production: traits and visual direction for Antigravity

Claude (orchestrator), 13 Dec 2026. Status: **proposal for Mr G**. It plans how the rest of the Resident trait art gets made, in what order, by whom, and how each piece is checked. It changes nothing in LOCKED. The trait system itself is Trait System v1 (the Claude Doc "Resident Trait System v1"; `canon/traits.md` until it is exported).

## Where the art stands (13 Dec)

| Part family | Trait System v1 wants | Have now | Source |
| --- | --- | --- | --- |
| Kin heads | 8 | 8 traced (Sheets 1 and 3) | PR #43, #48 |
| Masks | 10 flat, about 8 beaked | 4 flat + 4 beaked traced (Sheet 2) | PR #47 |
| Skins | 4 per kin (plain, split, patched, speckled) = 32 | 8 plain (the heads) | — |
| Markings | 5 + none | 2 hand-cut (brow, dome) | PR #43 |
| Garments | 8 Contour + 8 Assembly | 4 hand-cut placeholders | PR #43 |
| Overlays | 5 per lineage + none | 2 hand-cut (sash, straps) | PR #43 |
| Collars | 6, each in slender and broad | 4 hand-cut | PR #43 |
| Headgear | 8 + none, drawn per crown class | 1 hand-cut (mirror, 3 crowns) | PR #43 |
| Tools | 4 per craft = 16 | 4 hand-cut | PR #43 |
| Craft accents | 4 signal slots | 1 (Vandal slash) | PR #43 |
| Chaos layer | about 60 pieces (field, disc variant, overprint, texture, sticker, wear) | targets only | PR #44 |
| Specials | 24 hand-made | none | — |
| Founders as busts | 4 | composed on the rig | PR #43 |

The hand-cut parts in PR #43 proved the rig. They are plainer than the Gemini targets, so every family below is redrawn by Gemini and traced, the same way the heads and masks were. The hand-cut files stay as fallbacks until their traced replacements pass.

## The pipeline (unchanged from Sheets 1 to 3)

1. **Draw (IMG, Antigravity).** Gemini 4 Neon High with Nano Banana draws one part family per 2x2 sheet on a clean bone ground, using the traced heads and the founders sheet for scale. Raw output, palette-snapped PNG and the verbatim prompt go under `genesis/archive/targets/part-sheets/sheetN/`. One task per branch from `genesis/production-kit`, PR back into it.
2. **Trace (PIPE, Claude).** `residents/rig/trace.py` snaps each panel to the ten inks, vectorizes one even-odd path per ink, and places it on the rig anchors.
3. **Separate and recolour (PIPE).** Garments, overlays and collars are drawn in role inks and recoloured per colourway at render time (below).
4. **Check (PIPE, CI).** `qa/palette.py`, `qa/compat.py` (zones, both eyes visible, 64 px silhouette per kin), and byte budgets.
5. **Review.** Mr G looks at every sheet before it is traced. Builder ≠ reviewer: Gemini draws, Claude traces and checks, Mr G approves the look.

## Rules every sheet follows

These go into every IMG brief word for word, so no model has to remember them.

- **Paper.** Flat cut paper, bold solid filled shapes with hard crisp edges. No thin outlines, gloss, gradients, transparency, shadows, glow or texture inside a shape. No photoreal anything.
- **Inks.** Palette v2 only (`genesis/palette.json`), written with their hex codes in the prompt. No signal red on any part sheet: signal is a separate accent part on the craft's slot, so it can never double up.
- **Role inks for clothing.** Garments, overlays and collars are drawn in three role inks only: **terracotta #BE4E29 = body, rust #933621 = trim, mustard #CC893B = inner layer**, plus ink #231A23 for seams and bone #F3E7D2 for gaps. The renderer swaps the roles for the paired Trench's colourway (Chalk, Ironstone, Grey marl, Ochre shale; three each). This is why one drawing covers twelve colourways.
- **Framing.** Straight-on, front-facing, symmetric unless the part is asymmetric by design. Same scale as the founders sheet (`archive/targets/palette-v2/founders-pfp-2x2.png`). Clean bone ground, nothing in the panel but the part (and the neutral stand-in it sits on, where the brief says).
- **Zones.** Heads stop at the neck socket; garments and collars never rise above the collar socket; tools sit at the lower-right hand socket. Drapes on Cowl and Spire are part of the head and stop at the same cut height.
- **Prompt text.** No artist, studio, brand or franchise names. No text, logos, numbers or letters in the image (chaos-layer text is added later as outlined Archivo paths).
- **Never in the stand-in's ink.** No piece of a part, its shadow side included, is drawn in the stand-in head's sand #CCB8A0: the tracer reads sand as head and drops it (this cost the stitched mask its right half and the riveted mask half its mouth plate). Shade the part with plum or ink instead, and give it a closed ink outline all round.
- **Every part names its class.** A headgear item is drawn once per crown class it claims (wide, tall, swept). A mask is drawn flat and, where it can be, beaked. A collar is drawn for both neck widths. A missing variant means the tag is dropped, not faked.

## The sheets, in order

Each sheet is one brief in `ledger/inbox/`. Order follows what unblocks the most: the body below the neck first, because every Resident wears one, then what sits on the head, then the collage on top.

| Order | Brief | Sheet | Panels | Why now |
| --- | --- | --- | --- | --- |
| 1 | T-008 | Sheets 4–5: Contour garments | 8 garments, two 2x2 | Half of all Residents wear these |
| 2 | T-009 | Sheets 6–7: Assembly garments | 8 garments, two 2x2 | The other half; Vozinha's built cloak lives here |
| 3 | T-010 | Sheets 8–10: collars and overlays | 6 collars × 2 necks, 10 overlays | Hides the head–body joint; overlays add the lineage read |
| 4 | T-011 | Sheets 11–14: tools in hand | 16 tools | Craft must read at 64 px |
| 5 | T-012 | Sheets 15–17: headgear by crown | 8 items × their crown classes | Needs the fit table; most clash risk |
| 6 | T-013 | Sheets 19–20: masks to full count | 6 flat + 4 beaked | Masks carry the face; 4+4 is thin for 4,000 |
| 7 | T-014 | Sheets 21–26: skins and markings | 24 skin variants + 5 markings | Visible per-kin variety |
| 8 | T-015 | Sheets 27–30: chaos layer | fields, overprints, stickers | Uniqueness and mood, last because it sits on top |

Textures and wear (stipple, halftone, hatching, crease, pin holes, torn corner) are better written as small SVG pattern tiles in code than traced from rasters, and need T-007 (pattern support in `qa/palette.py`) first. They are a PIPE task for later, not an Antigravity sheet.

The 24 Specials and any change to the founders are Mr G's to direct. They are not briefed here.

### Names for the new parts (first pass, Mr G may rename)

- **Contour garments (one cut):** wrap robe, cowl robe, split robe, folded cape, poncho, tabard, stole drape, bias robe.
- **Assembly garments (built):** high coat, strap coat, riveted vest, buckled cloak (Vozinha's), patched jacket, plate coat, bandolier coat, toggle duster; added 13 Dec: windbreaker, oversized jersey, white suit (and the Contour sarong wrap). More parts per layer: `proposals/trait-inspiration-malokera.md`.
- **Collars:** band, wrap, high, cowl, strip ruff, toggle collar.
- **Overlays, Contour:** sash, rope belt, cord wrap, shoulder drape, pinned panel. **Assembly:** straps, harness, bandolier, buckle belt, rivet yoke.
- **Tools:** as Trait System v1 (Vandal: blade, needle, scalpel, stitch hook; Captionist: brush, stamp, quill, type stick; Billposter: paste pot, spatula, roller, poster roll; Splicer: film loop, reel, splicer, tape).
- **Headgear:** hood, head mirror, goggles, survey band, brim cap, ear flaps, paper crown, listening cone. The listening cone ties the Resident to the Listening Array without adding a new axis.
- **New masks, flat:** redaction visor, tally grill, split visor, survey plate, ladder mask, reel mask. **Beaked:** redaction visor, tally grill, split visor, survey plate.
- **Markings:** brow stitches, cheek ticks, survey dots, seam line, scar notch.
- **Signal accents (separate parts):** Vandal mask slash (have), Captionist brush tip, Billposter seal band, Splicer splice tab.

## How to run a brief in Antigravity

1. Open the repo in Antigravity on a fresh branch from `genesis/production-kit` named in the brief.
2. Start one agent per brief on **Gemini 4 Neon High**, image tool **Nano Banana**. Paste the brief's fenced block as the first message. The agent reads `context/` itself, so no pack is needed; in a plain chat, attach `dist/trenches-pack.md` from `context/pack.sh`.
3. Let the agent snap each panel to palette v2 and save raw, PNG and prompt side by side, as Sheets 2 and 3 did. It opens the PR.
4. Paste the agent's REPORT into the orchestrator chat. Claude traces, runs the checks, and logs the task.

Two sheets can run at once (for example T-008 and T-011), because they touch different folders.

## Checks a sheet must pass before it is traced

- Every pixel cluster maps to a palette v2 ink; 0 signal pixels on part sheets (report the script and its output).
- Panels are front-facing and at the founders' scale; parts stay inside their zones.
- Mr G has looked at it.

And after tracing (Claude): one part under 4 KB for clothing and 3 KB for small parts as a guide; a composed Resident ≤ 24 KB; `qa/compat.py` passes for every kin × every new above-neck variant; both eyes visible.

## Still for Mr G

1. The part names above: keep, rename or cut.
2. Whether the listening cone headgear goes in (it links Residents to the Array; it is one more crown-class item to draw).
3. Who draws the 24 Specials, and when.
