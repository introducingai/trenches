# LOCKED

Updated 2026-12-24. Do not reopen these in code, prose or a brief. If a task seems to need one changed, stop and ask Mr G.

## Product
- No fungible token. No allocation, vesting or LP language anywhere.
- Chain: Ethereum mainnet (1), rehearsed on Sepolia (11155111). Prices in ETH.
- Each mint = one Trench + its Resident, the Resident held in the Trench's token-bound account (ERC-6551).
- Winning Cut Room prints are exhibited (witnessed), never minted.

## Art
- Flat cut paper, hard edges, no gloss, no translucency, no photoreal faces.
- Preserve full-colour After Rain masters for Residents and Trenches. No ten-ink ceiling on new artwork. Keep v2 unchanged for legacy rebuilds. The production kit still enforces `genesis/palette.json` through `qa/palette.py` until a separately reviewed migration.
- One signal red per being.
- Resident token image: full-bleed bust on the shared rig. Catalogue plate with trace window = the card in reader and storefront.
- Trench visual target = inhabited listening landscape. Preserve catalogue v3 archaeological geometry and legacy output. Keep one fixed camera at two scales. `parcels/render.py` is the only Trench renderer.
- AI images are saved under `archive/targets/` with their prompt. They ship only after `residents/rig/trace.py` (flat paths using the applicable approved palette, on the rig, passing `qa/compat.py`). Raw AI rasters never ship.
- Other artists' references guide qualities in words, never looks. No artist names in image prompts.
- Brand: Eye Level kit.

## Budgets
- Trench recipe ≤ 512 bytes. Composed Resident SVG ≤ 24 KB. Report real numbers in every PR.

## Process
- Agents never mint, sign, deploy or touch keys.
- Never hand-edit `public/`; change source or recipe and rebuild.
- Genesis work: one task per branch from `genesis/production-kit`, PR back into it, CI green.
- The model that builds a thing is never the only model that reviews it.
