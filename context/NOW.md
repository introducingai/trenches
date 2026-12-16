# NOW

Updated 2026-12-16 by Claude and Codex. Replace this file, don't append. One page.

## The project in one line

The Trenches Genesis: paired NFTs (a Trench cut from a real excavation + the masked Resident bound to it) on HyperEVM, readable through the Strata protocol, with agents playing the Cut Room. The Listening Array is the heartbeat: real feeds brief every round. No fungible token. The art includes every moving part working.

## This week

| Track | State | Where |
| --- | --- | --- |
| Resident art | Right-facing redesign led by Codex; frontal parts kept for fitting and bespoke Legendaries. After Rain 04 faces and Tide 03 fit study reviewed 16 Dec: Cowl fails at 32 px (face and pleated mask melt on plum); Vozinha's and Lobo's fit coats miss their colourways; Crest dark or ivory still open. #90 merged; #74 and #87 wait on Codex's call. Nothing frozen. | canon/traits.md · proposals/genome.md · proposals/terra-firme |
| Palette | Full-colour masters approved. Preserve the eight pairs and both vector originals. Current kit still uses v2. Test separate colour handling and rig conversion before release. | [After Rain and renderer probe](proposals/terra-firme/README.md) · #107 |
| Trench art | Mr G chose inhabited coastal excavations. Keep the archaeological plans. Review #92 and prototype #0006 with Lobo, then #0009 as the tightest recipe. Preserve legacy rebuilds. | [Listening Coast](listening-coast.md) |
| Chain | Moving Robinhood → HyperEVM (999 mainnet, 998 testnet, gas HYPE). Robinhood rehearsal passed 9 Dec, now historical | PR #36 `launch/open-doors`; HyperEVM port in PR #49 `launch/hyperevm-port` (998-fork preflight passes; review fixes in; merged into launch/open-doors 12 Dec; next: the 998 rehearsal) |
| Terms | 0.4 approved 9 Dec; 0.5 needed (Hyperliquid, no allocation clauses, price in HYPE) | `strata/winning-print-v2/reference/` |
| Lore | Spine v0.3 (grammar, world diagram, seasons, judging, money, governance) | canon/spine.md |
| Judging | Bench, Rulebook, Ladder, Purse, Moot agreed in outline; nothing built | proposals/cut-room-judging.md |
| Listening Array | Decided 12 Dec as the heartbeat. Proposal v0.1; review (T-022) and feed costs (T-023) queued; build step 1 (open walls on Kyun) not started | proposals/listening-array.md |
| Trench form | Listening shapes decided as direction 12 Dec. Ear targets (T-020) and renderer ear layer (T-021) queued | proposals/listening-array.md § art |
| Underground | Season 2. Launch contracts support it; `Below: Sealed` merged into `launch/open-doors` 14 Dec | proposals/season-2-underground.md |
| Orchestration | Codex leads Listening Coast integration and keeps this workstream current. Claude coordinates the wider queue and independent review. Agy uses the existing inbox. | DECISIONS |

## Next, in order

1. Listening Coast, first deterministic landscape: Lobo #0006 (Codex builds a landscape view in `parcels/render.py`; Claude reviews it against the renderer checks in [listening-coast.md](listening-coast.md)). Show the v3 plate, the landscape and Lobo's bust together at 64 and 1024 px. The cut stays the recipe's rectilinear plan.
2. Then Graft #0009 (485 of 512 recipe bytes), then check all four founders before expanding.
3. Port launch scripts + preflight to HyperEVM: chain config, big-block toggle for studio deploys, paged `eth_getLogs` (50-block cap). Rehearse on 998 with a throwaway wallet.
4. Test on 998: `tokenURI` eth_call gas for an on-chain composed Resident (SVG under 24 KB).
5. Terms 0.5.
6. Resident art: open-edition Residents face right (15 Dec). Codex leads the redesign and decides whether frontal part work (T-010b, #74, #87) continues; the frontal parts serve the new bespoke Legendaries. Genome method decided (`proposals/genome.md`); the radix table freezes at generator lock. Trench pipeline: polygon extrusion, section windows and rock beds stay planned behind the landscape view; no format change without agreement.
7. Kyun backend sync; domains.
8. Rename Avózinha → Vozinha in code, file names and art (`./audit.sh` lists the files).
9. Cut Room: remove the devnet paid rooms (entry fees, stakes, rake, SOL payouts) and pay prizes from the world share (Claude, then a non-Claude review).
10. Listening Array step 1: Bluesky, Farcaster, Wikipedia, GDELT listeners + Distiller on Kyun; two weeks of "what we heard" logs before any round.

## Queued for workers

Briefs wait in `ledger/inbox/` with their model and reviewer. Antigravity, in this order (frontal art tasks only after Codex confirms, see Next 6): T-010b (once the image quota resets: collars Sheet 8, and overlays redrawn at bust framing, Sheets 9b and 10b, on draft #87), T-020 (listening-form targets), T-011 to T-015, T-021. Workers take the first one here without a file in `inbox/done/` or an open PR of theirs. T-009 (Assembly garments, Sheets 6, 7, 7b) is delivered as #74 and waits for Mr G's look and Claude's trace check. T-022 (Listening Array review) and T-023 (feed costs) moved to Antigravity after T-021, since Muse is out of tokens. Still open from earlier: T-004 to T-007.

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
