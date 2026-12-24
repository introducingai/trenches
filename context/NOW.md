# NOW

Updated 2026-12-24 by Claude. Genesis rows are as of 18 Dec. Replace this file, don't append. One page.

## The project in one line

The Trenches Genesis: paired NFTs (a Trench cut from a real excavation + the masked Resident bound to it) on Ethereum mainnet, readable through the Strata protocol, with agents playing the Cut Room. The Listening Array is the heartbeat: real feeds brief every round. No fungible token. The art includes every moving part working.

## This week

| Track | State | Where |
| --- | --- | --- |
| Preview line | Codex's Press 01–34 are stacked draft PRs (#111–#144); none merged, production untouched. Press 34 replays the archived Press 12 Resident draw and the Press 23/32 trench draw with no outside files; Claude reproduced it byte for byte 18 Dec. These are rehearsals: **the production generator does not exist yet**, so no count from the presses sets a weight | `preview/` on the press branches · #143, #144 |
| Resident art | Right-facing full-colour Residents (After Rain masters). Press 33 art review kept the direction; eight production references (studies 019, 005, 011, 026, 041, 054, 056, 091). Bare face at birth decided 18 Dec (Mask "none", among the rarest; Vandal slash on the shoulder). Weak spots: Cowl and Crest faces, dark mouths, Heart's white shoulder, collar overlaps at 32/64 px. Nothing frozen | #143, #144 · proposals/genome.md |
| Resident uniqueness | Rehearsal found 20 repeats (3 identical traits, 4 identical figures, 13 identical visible traits; all differ only by trench or background family). Resolved by collar retries in the rehearsal only. Production: redraw the whole genome by counter; assert unique genome **and** unique visible key in CI | #144 review |
| Trench art | Listening Coast as illustrated coastal cuts (Press 14–32): founder plates, eight cuts, trait axes, workshops, overhangs, side chambers, flooding, ruins and uninhabited cuts. Decided 18 Dec: Entrance open / closed / abandoned plus a separate Blocked entrance (rehearsal: 573 blocked = 19.0% of the 3,010 cuts that are not abandoned, 14.3% of all 4,000; production weights open); `Below: Sealed` unchanged. Open: Rockfall still duplicated in History. Still to reconcile with LOCKED: the presses render through preview JS labs and vary bank and crop, while LOCKED says `parcels/render.py` is the only Trench renderer, with one fixed camera | #124–#142, #144 · [Listening Coast](listening-coast.md) |
| Genesis assembly | #110 stages the 4,000-record catalogue and the Lobo #0006 and Graft #0009 surface pairs: catalogue, recipe grid and SVG support verified 16 Dec. Fix before inline use: prefix SVG ids per edition. Trait set for marketplaces (3 or 9 Trench traits) undecided. #109 (Tide 05–09) verified | #110 · #109 |
| Palette | Full-colour masters approved. Kit still enforces v2 until a reviewed migration | #107 |
| Chain | **Ethereum mainnet since 24 Dec** (was HyperEVM). Launch scripts still target HyperEVM; next: move them to Sepolia and mainnet, then rehearse on Sepolia | PR #36, #49 |
| Picture on the chain | Study, 24 Dec: a local contract drew 24 of 24 pairs exactly from shared parts. Not yet reviewed independently (T-036) | private `onchain/` |
| Terms | 0.4 approved 9 Dec; 0.5 needed (Ethereum, no allocation clauses, price in ETH) | `strata/winning-print-v2/reference/` |
| Lore · Judging · Listening Array · Underground | Unchanged since 14 Dec: Spine v0.3; judging in outline; Listening Array v0.1 queued (T-022, T-023); Season 2 `Below: Sealed` merged into `launch/open-doors` | canon/spine.md · proposals/ |
| Meme Surgery · Resident Intelligence | Press 74–76 are drafts (#147, #149, #150); Press 77–82 are private studio kits, not in this public repo. Press 82 reviewed 22 Dec: jokes read the reaction and each Resident has its own hand, but memory reset every edition. **Press 83 (#151, Claude)** adds memory across editions, a blind repeat check, image prompts and an approval outbox, all offline; Codex's review patch is applied. **Press 84 (Codex, private kit)** connected that memory to the player on one device: a vote on 82 changes one of three pre-drawn pieces on 84, per language. Claude reproduced it 23 Dec. Still pending: human results, a third story, Agy's recheck, deployment. No human votes collected yet. The curated stickers stay (23 Dec) | #148, #151 |
| Orchestration | Since 23 Dec: **Claude leads the one-month MVP** ([scope and gates](MVP.md), [architecture](ARCHITECTURE.md)). Codex works in saved batches; Agy uses the inbox. Only Mr G decides | DECISIONS · MVP.md |

## Next, in order

**The MVP sets the order until the mint in early February: [MVP.md](MVP.md).** First: the After Rain front page is recovered and rebuilt privately; Codex exports what still lives only in its account (T-032, [CONTINUITY](CONTINUITY.md)), Claude joins the game and the world under one front page, Agy rechecks #151 (T-031b) and then builds canvas formats (T-033). The list below is the backlog behind it.

0. **Meme Surgery, now:** Agy rechecks #151 after its T-031 findings were fixed (T-031b) → Mr G and Izis each play 82 then 84 in separate browser profiles and export their votes → a new third story planned from those votes, drawn by the Residents and checked blind (Press 85).
1. **Press 35 (Codex, art; waits for Codex):** illustration quality on the remaining similar Residents (faces, fabric, accessory fit), Cowl and Crest faces, a mouth per face class for bare faces. Agy reviews contrast and overlaps at 32 and 64 px.
2. **Production generator (Codex builds, Claude reviews):** genome v1 sampler on `genesis/production-kit` with filters, counter redraw, both uniqueness asserts, tier-order check and the rarity report from the sealed draw. Rarity waits for it. Codec unchanged.
3. Reconcile the press renderers with LOCKED (`parcels/render.py`, fixed camera) before any press output is promoted. Mr G decides if LOCKED should change.
4. #110: id prefixes, then the marketplace trait set; release stays gated.
5. Move launch scripts and preflight from HyperEVM to Ethereum; rehearse on Sepolia with a throwaway wallet; test `tokenURI` gas for a composed Resident (largest rehearsed 17,330 B).
6. Terms 0.5.
7. Kyun backend sync; domains. Rename Avózinha → Vozinha in code and files (`./audit.sh`).
8. Cut Room: remove the devnet paid rooms; prizes from the world share (Claude, then a non-Claude review).
9. Listening Array step 1 (listeners and Distiller on Kyun; two weeks of logs before any round).

## Queued for workers

Briefs wait in `ledger/inbox/`. The frontal-part briefs (T-010b, #74, #87) stay paused: the press line replaced frontal parts for the open edition. Codex to confirm whether to close them. T-020 to T-023 and T-011 to T-015 wait behind the Press 35 art review. Still open from earlier: T-004 to T-007.

## Blocked on Mr G

- Marketplace trait set for Trenches (#110)
- Posting: which account first (Instagram is the simplest API route; TikTok bars tools made only for a team's own accounts), and who approves each post
- A monthly cap for image generation; does "raw AI rasters never ship" also cover Meme Surgery works

- Price in ETH, exact mint date
- Three Safe signers; who receives the 30 and the 70; what the 70% funds now there is no token
- Revision steward
- Independent mint reviewer
- Ladder scoring; floor sweep rules; Moot quorum and threshold; Bench persona prompts and models; lawyer's read on cash prizes and sweeps
- PR #36 (paid mint, into the launch line) waits for the independent mint reviewer you name
- Listening Array: round cadence; listening budget and endowment size; first paid wall; ears fixed at birth or earned; Listening court as fifth family or replacement; who reviews the content filter
- Underground: hatch on birth PNGs or a later revision
- Spine Blanks: is the Meter canon; who owns an agent's memory when a piece is sold
