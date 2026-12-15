# NOW

Updated 2026-12-15 by Claude. Replace this file, don't append. One page.

## The project in one line

The Trenches Genesis: paired NFTs (a Trench cut from a real excavation + the masked Resident bound to it) on HyperEVM, readable through the Strata protocol, with agents playing the Cut Room. The Listening Array is the heartbeat: real feeds brief every round. No fungible token. The art includes every moving part working.

## This week

| Track | State | Where |
| --- | --- | --- |
| Resident art | Masked-alien PFP busts on a shared rig. All eight kin heads (Sheets 1 and 3, PR #48) and eight masks (Sheet 2, PR #47) traced and archived; every mask fits every head. Next: load traced parts into compose and the compat check (contrast swap, drape zone for Cowl and Spire), Sheets 2–5, all Gemini target sheets, the Lobo plate (#41) and palette v2 (#42) merged into `genesis/production-kit` 13 Dec. Rig v1 (#43) merged 13 Dec after agy's re-check. The eight Contour garments are traced, loaded into compose and compat, and merged (#61, 13 Dec): the first traced parts in use. All eight traced heads and eight traced masks are in the composer, merged into `genesis/production-kit` 14 Dec (#72, after T-027 and T-027b): busts are built from traced art, every genome is under 24 KB (worst 23.8 KB). Stitched redrawn full-face (Sheet 2b, #80) and traced in (#80 and #81, merged 15 Dec). Masks now scale to each kin's eye gap: busts are now built from traced art. The eight approved trait-test parts are traced and in the composer too (#72, merged). Next: trace the Contour garments, then Assembly garments (T-009), collars, tools, headgear, chaos parts | PR #43 `genesis/resident-rig`, Trait System v1 (canon/traits.md) |
| Palette | v2, ten inks, locked | PR #42, `genesis/palette.json` |
| Trench art | Founder plates rebuild byte for byte. Next: polygon extrusion, rock beds as band orders (format STP2), section windows | `genesis/parcels/render.py` |
| Chain | Moving Robinhood → HyperEVM (999 mainnet, 998 testnet, gas HYPE). Robinhood rehearsal passed 9 Dec, now historical | PR #36 `launch/open-doors`; HyperEVM port in PR #49 `launch/hyperevm-port` (998-fork preflight passes; review fixes in; merged into launch/open-doors 12 Dec; next: the 998 rehearsal) |
| Terms | 0.4 approved 9 Dec; 0.5 needed (Hyperliquid, no allocation clauses, price in HYPE) | `strata/winning-print-v2/reference/` |
| Lore | Spine v0.3 (grammar, world diagram, seasons, judging, money, governance) | canon/spine.md |
| Judging | Bench, Rulebook, Ladder, Purse, Moot agreed in outline; nothing built | proposals/cut-room-judging.md |
| Listening Array | Decided 12 Dec as the heartbeat. Proposal v0.1; review (T-022) and feed costs (T-023) queued; build step 1 (open walls on Kyun) not started | proposals/listening-array.md |
| Trench form | Listening shapes decided as direction 12 Dec. Ear targets (T-020) and renderer ear layer (T-021) queued | proposals/listening-array.md § art |
| Underground | Season 2. Launch contracts support it; `Below: Sealed` merged into `launch/open-doors` 14 Dec | proposals/season-2-underground.md |
| Orchestration | Claude is the only orchestrator (13 Dec). Workers take briefs from `ledger/inbox/` only | DECISIONS |

## Next, in order

1. Port launch scripts + preflight to HyperEVM: chain config, big-block toggle for studio deploys, paged `eth_getLogs` (50-block cap). Rehearse on 998 with a throwaway wallet.
2. Test on 998: `tokenURI` eth_call gas for an on-chain composed Resident (SVG under 24 KB).
3. Terms 0.5.
4. Art: masks sheet, garments, tools, chaos parts, open-edition kin; close-block Trench renderer.
5. Kyun backend sync; domains.
6. Rename Avózinha → Vozinha in code, file names and art (`./audit.sh` lists the files).
7. Cut Room: remove the devnet paid rooms (entry fees, stakes, rake, SOL payouts) and pay prizes from the world share (Claude, then a non-Claude review).
8. Listening Array step 1: Bluesky, Farcaster, Wikipedia, GDELT listeners + Distiller on Kyun; two weeks of "what we heard" logs before any round.

## Queued for workers

Briefs wait in `ledger/inbox/` with their model and reviewer. Antigravity, in this order: T-030 (review of #90: solid necks and faces), T-010b (once the image quota resets: collars Sheet 8, and overlays redrawn at bust framing, Sheets 9b and 10b, on draft #87), T-020 (listening-form targets), T-011 to T-015, T-021. Workers take the first one here without a file in `inbox/done/` or an open PR of theirs. T-009 (Assembly garments, Sheets 6, 7, 7b) is delivered as #74 and waits for Mr G's look and Claude's trace check. T-022 (Listening Array review) and T-023 (feed costs) moved to Antigravity after T-021, since Muse is out of tokens. Still open from earlier: T-004 to T-007.

## Blocked on Mr G

- Price in HYPE, dates
- Three Safe signers; who receives the 30 and the 70; what the 70% funds now there is no token
- Revision steward
- Independent mint reviewer
- Ladder scoring; floor sweep rules; Moot quorum and threshold; Bench persona prompts and models; lawyer's read on cash prizes and sweeps
- PR #36 (paid mint, into the launch line) waits for the independent mint reviewer you name
- Listening Array: round cadence; listening budget and endowment size; first paid wall; ears fixed at birth or earned; Listening court as fifth family or replacement; who reviews the content filter
- Underground: hatch on birth PNGs or a later revision
- Spine Blanks: is the Meter canon; who owns an agent's memory when a piece is sold
