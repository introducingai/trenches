# Genesis production status (9 Dec 2026)

| Piece | State | Check |
| --- | --- | --- |
| GPT founder kit (Console, Graft, Avózinha, #3132, #0043) | Reproduces 25 canonical files byte for byte | `python3 rebuild.py`, `python3 qa/check.py public .`, `node check-audio.mjs` |
| Catalogue-driven Trench draft (#3132, #0043, #0009, #0006) | Deterministic, not yet merged into `parcels/` | `node claude-parcels/render.mjs 3132 43 9 6` |
| Lobo (Assembly, Splicer) Resident plate | Not started | — |
| Founder pairs | Console + #3132, Avózinha + #0043, Graft + #0009, Lobo + #0006 | Standard doc, "Decisions, 8 Dec" |
| Trench target art | Nano Banana renders for #3132 (chalk study) and #0043 | Reference only, never token images |

Next: fold the catalogue bed strata, traits, accents and backdrop into `parcels/render.py`. Then build Lobo. Then run the acceptance tests on all eight founder plates.

`archive/` keeps the historical testnet pair evidence, the Resident anatomy patch and earlier studies. `docs/launch/` holds the treasury Safe setup and the Muse review reconciliation.
