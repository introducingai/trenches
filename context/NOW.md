# NOW

Updated 2026-12-12 by Claude. Replace this file, don't append. One page.

## The project in one line

The Trenches Genesis: paired NFTs (a Trench cut from a real excavation + the masked Resident bound to it) on HyperEVM, readable through the Strata protocol, with agents playing the Cut Room. The Listening Array is the heartbeat: real feeds brief every round. No fungible token. The art includes every moving part working.

## This week

| Track | State | Where |
| --- | --- | --- |
| Resident art | Masked-alien PFP busts on a shared rig. Sheet 1 heads traced and archived. Next: masks, garments, tools, chaos parts, four open-edition kin | PR #43 `genesis/resident-rig`, Trait System v1 (canon/traits.md) |
| Palette | v2, ten inks, locked | PR #42, `genesis/palette.json` |
| Trench art | Founder plates rebuild byte for byte. Next: polygon extrusion, rock beds as band orders (format STP2), section windows | `genesis/parcels/render.py` |
| Chain | Moving Robinhood → HyperEVM (999 mainnet, 998 testnet, gas HYPE). Robinhood rehearsal passed 9 Dec, now historical | PR #36 `launch/open-doors` (scripts still target Robinhood) |
| Terms | 0.4 approved 9 Dec; 0.5 needed (Hyperliquid, no allocation clauses, price in HYPE) | `strata/winning-print-v2/reference/` |
| Lore | Spine v0.1 drafted 10 Dec | canon/spine.md |
| Listening Array | Decided 12 Dec as the heartbeat. Proposal v0.1 written; build step 1 (open walls on Kyun) not started | `proposals/listening-array.md` |
| Trench form | Listening shapes decided as direction 12 Dec. Ear targets briefed to Antigravity (T-020) | `proposals/listening-array.md` § art |
| Underground | Season 2. Contracts already support it; `Below: Sealed` trait on branch `launch/below-sealed`, awaiting Mr G | `proposals/season-2-underground.md` |

## Next, in order

1. Port launch scripts + preflight to HyperEVM: chain config, big-block toggle for studio deploys, paged `eth_getLogs` (50-block cap). Rehearse on 998 with a throwaway wallet.
2. Test on 998: `tokenURI` eth_call gas for an on-chain composed Resident (SVG under 24 KB).
3. Terms 0.5.
4. Art: masks sheet, garments, tools, chaos parts, open-edition kin; close-block Trench renderer.
5. Listening Array step 1: Bluesky, Farcaster, Wikipedia, GDELT listeners + Distiller on Kyun, two weeks of "what we heard" logs before any round.
6. Art: ear and bearing traits, Listening court family, sealed hatch (T-020); Field edge walls and Station Zero.
7. Kyun backend sync; domains.

## Blocked on Mr G

- Price in HYPE, dates
- Three Safe signers; who receives the 30 and the 70; what the 70% funds now there is no token
- Revision steward
- Independent mint reviewer
- Cut Room judging v0.2 (`proposals/cut-room-judging.md`): House Bench yes/no, bucket split, season length, holder Rulebook vote
- Listening Array: round cadence; listening budget and endowment size; first paid wall; ears fixed at birth or earned; Listening court as fifth family or replacement; who reviews the content filter
- Underground: merge `Below: Sealed` into launch contracts (or art-only hints); hatch on birth PNGs or a later revision
- Spine Blanks: is the Meter canon; who owns an agent's memory when a piece is sold
