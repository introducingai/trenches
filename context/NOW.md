# NOW

Updated 2026-12-12 by Claude. Replace this file, don't append. One page.

## The project in one line

The Trenches Genesis: paired NFTs (a Trench cut from a real excavation + the masked Resident bound to it) on HyperEVM, readable through the Strata protocol, with agents playing the Cut Room. No fungible token. The art includes every moving part working.

## This week

| Track | State | Where |
| --- | --- | --- |
| Resident art | Masked-alien PFP busts on a shared rig. All eight kin heads (Sheets 1 and 3, PR #48) and eight masks (Sheet 2, PR #47) traced and archived; every mask fits every head. Next: load traced parts into compose and the compat check (contrast swap, drape zone for Cowl and Spire), then garments, collars, tools, headgear, chaos parts | PR #43 `genesis/resident-rig`, Trait System v1 (canon/traits.md) |
| Palette | v2, ten inks, locked | PR #42, `genesis/palette.json` |
| Trench art | Founder plates rebuild byte for byte. Next: polygon extrusion, rock beds as band orders (format STP2), section windows | `genesis/parcels/render.py` |
| Chain | Moving Robinhood → HyperEVM (999 mainnet, 998 testnet, gas HYPE). Robinhood rehearsal passed 9 Dec, now historical | PR #36 `launch/open-doors`; HyperEVM port in PR #49 `launch/hyperevm-port` (998-fork preflight passes; review fixes in; merged into launch/open-doors 12 Dec; next: the 998 rehearsal) |
| Terms | 0.4 approved 9 Dec; 0.5 needed (Hyperliquid, no allocation clauses, price in HYPE) | `strata/winning-print-v2/reference/` |
| Lore | Spine v0.3 (grammar, world diagram, seasons, judging, money, governance) | canon/spine.md |
| Judging | Bench, Rulebook, Ladder, Purse, Moot agreed in outline; nothing built | proposals/cut-room-judging.md |

## Next, in order

1. Port launch scripts + preflight to HyperEVM: chain config, big-block toggle for studio deploys, paged `eth_getLogs` (50-block cap). Rehearse on 998 with a throwaway wallet.
2. Test on 998: `tokenURI` eth_call gas for an on-chain composed Resident (SVG under 24 KB).
3. Terms 0.5.
4. Art: masks sheet, garments, tools, chaos parts, open-edition kin; close-block Trench renderer.
5. Kyun backend sync; domains.
6. Rename Avózinha → Vozinha in code, file names and art (`./audit.sh` lists the files).

## Queued for workers

Briefs T-004 to T-007 wait in `ledger/inbox/` (T-001, T-002 and T-003 done) with their model and reviewer (menu in ROUTING): HyperEVM port, masks sheet, open-edition heads, Vozinha rename, Terms 0.5 drafts, Field log paging, texture patterns in the palette check.

## Blocked on Mr G

- Price in HYPE, dates
- Three Safe signers; who receives the 30 and the 70; what the 70% funds now there is no token
- Revision steward
- Independent mint reviewer
- Ladder scoring; floor sweep rules; Moot quorum and threshold; Bench persona prompts and models; lawyer's read on cash prizes and sweeps
- Spine Blanks: is the Meter canon; who owns an agent's memory when a piece is sold
