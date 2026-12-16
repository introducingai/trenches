# Resident genome v1: 8 bytes, mixed radix

15 December 2026 · Claude. **Method decided by Mr G, 15 Dec:** the genome stays 8 bytes, packed as one mixed-radix number, with Ore and Chimera inside it. The radix table below freezes at generator lock, after Codex's right-facing redesign settles the pools.

## Encoding

- One unsigned 64-bit integer per Resident, stored big-endian.
- **Generated Residents:** `x = f0 + n0·(f1 + n1·(f2 + …))` over the fields in the order below, each `fi` in `0..ni-1`. Decode with repeated `f = x % n; x = x / n`. Every generated genome is below `P`, the product of all `ni`.
- **Bespoke Legendaries** (the new frontal tier): `x = P + i`, where `i` is the Legendary's catalogue index. They share one genome space with the generated Residents, with no flag bit and no collision.
- With today's pools `P ≈ 2^56.8`, so 57 bits are used and 7 stay free for growth before lock. Plain bit fields would need 63 bits.

## Fields

Sizes count every value at lock, "none" included where none is a real value. Values within a pool are indexed inside their parent (the kin's face or crown class, the lineage, the craft).

| # | Field | Values now | Indexed within | Notes |
| --- | --- | ---: | --- | --- |
| 0 | Kin | 8 | All | Quota per kin |
| 1 | Skin | 11 | Kin | 0–3 plain, split, patched, speckled; 4–10 Chimera, the donor being one of the other seven kin |
| 2 | Craft | 4 | All | Dealt by quota, 1,000 each |
| 3 | Tool | 5 | Craft | Includes the street-trade fifth tool |
| 4 | Garment | 11 | Lineage | Contour 10, Assembly 11 (Malokera garments included) |
| 5 | Overlay | 9 | Lineage | 4 per lineage, shared overlays, bolt-on panel (Assembly), none |
| 6 | Collar | 10 | All | No none: the collar covers the neck joint |
| 7 | Markings | 11 | All | 10 and none |
| 8 | Mask | 14 | Face class | No none |
| 9 | Headgear | 15 | Crown class | 14 and none |
| 10 | Ore | 3 | All | None, crown inlay, disc inlay |
| 11 | Field | 54 | All | 18 field types × up to 3 ink variants |
| 12 | Disc variant | 4 | All | Solid, ring, broken ring, no disc |
| 13 | Overprint | 67 | All | One joint code: none, one of 11, or two of 11 (the density cap) |
| 14 | Texture | 8 | All | 7 and none |
| 15 | Sticker | 15 | All | 14 and none |
| 16 | Wear | 6 | All | 5 and none |

## Derived at render time, never stored

- Lineage and founder, from craft.
- Disc linework, colourway and Ore's gem, from the paired Trench's family and bed.
- Which drawing a mask or headgear index means, from the kin's face and crown class.

## Ore and Chimera

This replaces "one trait-code byte each" (13 Dec).

- **Ore** stores only whether there is an inlay and where: 3 values, about 3% present. The gem follows the paired Trench's bed, so a pair shares its find. This costs 1.6 bits, not 8.
- **Chimera** is a skin value. Codes 4–10 name the donor kin, skipping the Resident's own kin; about 2% in total. Skin plus donor costs 3.5 bits, not 2 + 8.

## Rarity and determinism

- **No weight changes.** Item pools still draw 60/30/9/1; Ore about 3%, Chimera about 2%; craft by quota; kin quotas; tool, collar and skin flat (Chimera aside). The encoding stores the outcome of a draw and changes no weight.
- **Generation is unchanged:** a committed seed, a fixed draw order, filters before draws, and uniqueness redrawn by counter. Encoding is a pure function of the drawn values.
- **CI test:** `decode(encode(g)) == g`. The prototype round-tripped 200,000 random genomes, and its joint skin and overprint codes decode exactly.
- **The rarity report** counts decoded genomes, overall and per kin, as before.

## Lock checklist

1. Codex's right-facing redesign settles the face and crown classes and every pool size.
2. Freeze the field order and this table; recompute `P` and check `P + L < 2^64`, where `L` is the Legendary count.
3. Ship the reference encoder and decoder with tests beside the generator. The ResidentRenderer's on-chain decoder must match it on every test vector, in a second language.
4. Decode rejects any index beyond the pool its lineage, craft, face or crown class selects (the radix is the largest pool, so shorter pools leave invalid codes).
5. Every founder's genome is written out in full in `founders.json`. No field may fall back to a dictionary's first entry.
6. Rarity: in every pool and face class, per-item odds keep tier order (each common at least each uncommon, each uncommon at least each rare, and so on). "None" has its own declared weight per slot. The rarity report gives realized counts from the sealed draw, overall and per kin.
7. Seal one manifest binding the seed commit, the generator code hash, the codec version and dictionary hash (canonical JSON, order significant), the genome table root, the founder genomes, the Specials and Legendary manifests and the parts-library hash. The renderer contract holds the same dictionary hash.

## Reconciled with Pair Lab 01 (#98, 16 Dec)

Codex's lab is an earlier rehearsal; its dictionaries are not frozen. What this spec takes from it, and where it differs:

| Topic | #98 | This spec |
| --- | --- | --- |
| Packing | 6-byte mixed radix, then a byte for Ore and a byte for the donor | One 8-byte mixed radix; the same dictionaries would take about 50.8 bits instead of 62.8 |
| Versioning | Version and dictionary hash outside the bytes, bound in the manifest | Adopted (lock item 7) |
| Invalid codes | Rejects unused Assembly indices, unsorted print pairs | Adopted as lock item 4; the joint overprint code has no unsorted pairs to reject |
| Ore | Presence only; temple inlay and a bed facet; gem by bed, ironstone gold on even homes and emerald on odd | Placement open (2 or 3 values); the parity split is one answer to the five-gems question |
| Chimera | Donor byte 1–8; skin plain and markings none when present | Skin codes 4–10; "no competing markings" kept as a compatibility filter |
| Colourway | Stored, 3 values | Open: the master spec derives it from the paired Trench |
| Rarity | Empty tiers fall back to common; uniform pick inside a tier | Lock item 6; the decision (60/30/9/1) is unchanged |
| Specials | Placeholder flags on generated genomes | Open: generated range with dictionary entries of their own, or the bespoke range like Legendaries |
| Workshop cues | Per craft, in the pair study view | Never in the Trench renderer (its input is the recipe alone); a pair card, or the Resident's field layer if Mr G wants them in birth art |

## Hypothetical: a no-mask entry

Analysis only. No drop rate is assigned and birth rules are unchanged.

- **Genome:** the mask radix goes from 14 to 15 per face class. `P` grows from 56.80 to 56.90 bits, and the space above it stays 137 times `P`. No byte is added.
- **Vandal:** the craft's one signal is the mask slash, so a no-mask Vandal has no signal slot. Either exclude no-mask for Vandals or move the slash to a reviewed slot.
- **Odds by tier placement**, with today's drawn masks and #98's temporary bins:

| No-mask placed in | Flat (7 kin) | Beaked (Crest) | All Residents, Vandals excluded |
| --- | ---: | ---: | ---: |
| Common | 10.17% | 14.00% | 8.03% |
| Uncommon | 15.00% | 15.00% | 11.25% |
| Rare | 4.50% | 9.00% | 3.85% |
| Legendary | 1.00% | 1.00% | 0.75% |

The same tier gives a different rate per face class, because the pools differ in size. Today, uniform picks inside a tier already give the stitched mask (the only uncommon flat mask) 30.0% against 12.2% for each common.

## Proposals in review (After Rain 04, #103, 16 Dec)

Codex's recommendations, reviewed by Claude on #103. None is adopted until Mr G decides; nothing freezes before the conflicts below are settled.

| Proposal | Review |
| --- | --- |
| Colourway stored as A/B/C, resolved with the home bed | Agree; founders already match (Console A, Graft B, Vozinha C, Lobo A) |
| Ore as presence only, at a fixed near-temple site; covering parts filtered out for that draw | Agree. Chimera on the far temple won't read facing right; the rear crown would |
| Gems: chalk silver, grey marl niobium, ochre shale sapphire, ironstone gold (even homes) or emerald (odd) | Workable; silver on bone skin and niobium on dark heads need an ink keyline and a bone facet |
| Specials in the ordinary range with exclusive allowlisted fields | Workable; the exclusive values enlarge P and the allowlist lives in the manifest |
| Eight Legendaries (one per kin, two per craft) at P to P+7; the 1% item tier renamed Relic | Arithmetic holds (991 generated per craft); the manifest must carry each Legendary's kin and craft; the rename needs Mr G |
| Bare face as an option; Vandal slash on a fixed shoulder seam when bare; tiers among equipped masks | Agree. Choose the encoding: a "none" mask code (+0.10 bit, bare at birth) or a bare flag over a hidden mask (+1 bit) |
| P after colourway, two-value Ore and a no-mask code | 57.90 bits, about 6 spare |

**Conflicts to settle before the freeze:** Crest's face (ivory in the study, ink today and on founder Graft); whether the founders turn right (their assignments stay); founder-only markings `brow` and `dome` in the markings dictionary; the Chimera site; Spire's veil and Cowl's hood crossing into the garment zone; crown clearance on Fan, Spire, Cowl, Anvil and Crest, which affects headgear by crown class; role mappings for mid-purple, teal and pink, and no signal-red carnation; a fixed signal for bare Vandals; the bare-face encoding; "Terra Roxa" against the English-only rule.

## Open for Mr G

- Colourway: stored in the genome (3 values, fits in the spare range; founders keep their chosen colourways) or derived from the paired Trench.
- Ore placement: fixed (temple inlay and bed facet) or a choice of crown or disc.
- Specials: generated genomes with entries of their own, or bespoke values beside the Legendaries.

- Five gems, four beds: map each bed to one gem (one gem drops, or stays for Legendaries), or let bed and colourway pick from all five.
- "Legendary" now names both the 1% item tier and the bespoke frontal tier; one needs a different word before the metadata locks.
- How many Legendaries.
