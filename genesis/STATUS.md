# Genesis production status (9 Dec 2026)

| Piece | State | Check |
| --- | --- | --- |
| Founder plates: Trenches #3132, #0043, #0009, #0006; Residents Console, Graft, Avózinha, Lobo | 40 canonical files rebuild byte for byte from recipes | `python3 rebuild.py`, `python3 qa/check.py public .`, `node check-audio.mjs` |
| Trench recipes | 99, 123, 485 and 145 bytes, all under 512 | `parcels/recipes/*.json` |
| Palette | v2, ten inks from the Gemini studies, locked in `palette.json` (PR #42); no translucency | `python3 qa/palette.py` |
| Single Trench renderer | `parcels/render.py` only, cuts at true catalogue width | — |
| Lobo (Assembly, Splicer) | `residents/recipes/lobo.cut` traced from `archive/targets/lobo-target.jpg` (PR #37, two eye slits): 2,630 recipe bytes, 4,678 with its table, signal 0.09% | `python3 residents/build.py` |
| Paid mint (PR #36) | Revisions and agent mandates added; testnet rehearsal passed 9 Dec (sale, drand draw, two mints, withdraw, a revision and a scoped mandate) | `nft/launch/rehearsal-genesis/RUNBOOK.md` |

## Next renderer work
1. Extrude the plan's real polygons instead of a height grid, so diagonal edges are clean like the Gemini targets.
2. Catalogue rock beds (Chalk, Ironstone, Grey marl, Ochre shale) as band orders in the five inks. This needs one extra recipe byte (format STP2).
3. Section windows drawn as separate cuts, and the trait marks (postholes, ranging pole, brush stroke).

## Open questions for Mr G (later)
- Final price per pair and the allowlist wave (working figures: 0.035 and 0.045 ETH), and the dates.
- The three treasury Safe signers, and who receives the 30 and the 70.
- The steward for the revision book (the Safe, or a separate release key).
- The independent mint auditor.
- Domains and the Kyun sync.

Approved on 9 Dec: Genesis Terms 0.4, pinned by hash in the rehearsal rights document.
