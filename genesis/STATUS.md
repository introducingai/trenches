# Genesis production status (9 Dec 2026)

| Piece | State | Check |
| --- | --- | --- |
| Founder plates: Trenches #3132, #0043, #0009, #0006; Residents Console, Graft, Avózinha | 35 canonical files rebuild byte for byte from recipes | `python3 rebuild.py`, `python3 qa/check.py public .`, `node check-audio.mjs` |
| Trench recipes | 99, 123, 485 and 145 bytes, all under 512 | `parcels/recipes/*.json` |
| Palette | Locked to five inks in `palette.json`; no translucency | `python3 qa/palette.py` |
| Single Trench renderer | `parcels/render.py` only, cuts at true catalogue width | — |
| Lobo (Assembly, Splicer) | Waiting for the approved target | — |
| Paid mint (PR #36) | Revisions and agent mandates added, preflight regenerated, testnet rehearsal kit ready | `nft/launch/rehearsal-genesis/RUNBOOK.md` |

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
