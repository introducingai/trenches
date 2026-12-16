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
3. Ship the reference encoder and decoder with tests beside the generator. The ResidentRenderer's on-chain decoder must match it on every test vector.
4. Seal: commit the seed hash and the genome table.

## Open for Mr G

- Five gems, four beds: map each bed to one gem (one gem drops, or stays for Legendaries), or let bed and colourway pick from all five.
- "Legendary" now names both the 1% item tier and the bespoke frontal tier; one needs a different word before the metadata locks.
- How many Legendaries.
