# DECISIONS

Updated 2026-12-24. Newest first. Only Mr G makes a decision; anyone may record one he made. When a decision replaces an older one, the old row stays and gets its replacement in **Superseded by**, and its phrases go in `superseded.txt` so `audit.sh` can find leftovers.

| Date | Decision | Supersedes | Superseded by |
| --- | --- | --- | --- |
| 2026-12-24 | **Season 1's frame is "The First Words":** a people below us is making its first language. We bring them things, open the rock between them, and learn to read. A new module joins only if it gives them something to sense, do or say | — | — |
| 2026-12-24 | Codex's redrawn Bubble lung mask and Kiln smock are approved; the rest of T-035 follows at that level | — | — |
| 2026-12-24 | The collection mints on **Ethereum mainnet**. It holds the pairs, the pictures, the digs and finished layers. Play and votes stay on our server; only final results are written. Rehearse on Sepolia, under the rules of the Glamsterdam upgrade | "The mint stays on HyperEVM" (23 Dec) and "Collection moves to HyperEVM; price in HYPE" (10 Dec) | — |
| 2026-12-24 | **Minting digs the Trench:** the collector's own transaction writes their Trench's backdrop into the chain. Built only if the T-036 review finds no hole | — | — |
| 2026-12-24 | The mint moves to **early February 2027**, after Ethereum's upgrade, expected 26 January. Art freeze 8 January, free game 15 January and go or no-go 20 January stay | Mint on 22 January (MVP) | — |
| 2026-12-24 | Residents gain six poses, held tools, coat dyes and five skin tones for pale heads. Weights freeze with the generator | One pose for all open-edition Residents | — |
| 2026-12-23 | The curated Meme Surgery sticker set stays as it is and may grow. Finished memes are exhibited, never minted. Milady and Remilio are under the Viral Public License (copyleft), not CC0: memes using them carry that license | "Remove the Milady and Remilio stickers before any public build" (Claude's note in NOW, never a decision) | — |
| 2026-12-23 | The coastal illustrated look is used for all 4,000 Trenches, from one renderer built on the real excavation plans. `parcels/render.py` stays the only Trench renderer until that one is reviewed | Uniform slab (15 Dec row, extended to the full collection) | — |
| 2026-12-23 | The mint stays on HyperEVM (Elysium considered) | — | 2026-12-24, Ethereum mainnet |
| 2026-12-23 | Strata is the protocol and standard, The Trenches its application and showcase, Strata Market its marketplace face, and the Digs a bounty section where people plug in their own agents. After Rain 3D is the visual base, with the earlier frontend's controls. See [ARCHITECTURE](ARCHITECTURE.md) | — | — |
| 2026-12-23 | Claude leads a one-month MVP; Codex works in saved batches on what only it must do ("we are gonna have to take the lead here… im taking my bets with you"). Scope and gates: [MVP](MVP.md) | Codex leads the art and the game (earlier 23 Dec) | — |
| 2026-12-23 | Codex leads the art and the game. Claude handles Resident memory, safety checks and independent review | Claude takes the lead for now (22 Dec) | 2026-12-23, Claude leads the MVP |
| 2026-12-22 | Claude takes the lead for now, while Codex is out of usage. Direction: Residents eventually post to X, TikTok, Instagram and others on their own, and use AI image generation to help their canvas work and improve the tool. How and when each is switched on is still to be decided | Codex leads the press line (15 Dec), for the time Codex is away | 2026-12-23, roles split |
| 2026-12-18 | Residents can be born bare-faced: the Mask pool gains an explicit "none" value (one more code, about 0.1 bit; codec otherwise unchanged). It is meant to be among the rarest face traits, with its exact weight set with the production generator. Bare Vandals carry their signal slash on the shoulder of the garment | Mask has no none (genome v1, 15 Dec); every Resident masked | — |
| 2026-12-18 | Trench entrance traits: **Entrance** open / closed / abandoned, plus a separate **Blocked entrance** attribute (rockfall), independent of the entrance. `Below: Sealed` stays as it is. Weights provisional until the production generator | Every sealed entrance gets rockfall (Press 32 rehearsal) | — |
| 2026-12-16 | Preserve the full colour and illustration detail of After Rain for Resident and Trench art. New masters can use more than ten inks. The production kit still enforces v2 pending a separately tested migration. Keep historical rebuilds intact. See [the colour checks](proposals/terra-firme/README.md). | The ten-ink ceiling for new artwork only | — |
| 2026-12-15 | Open-edition Residents face right. Frontal compositions are reserved for a new tier of bespoke Legendaries. Codex leads the Resident redesign, and decides whether frontal part work continues meanwhile. The separate Primordial art direction is preserved; the adopted Malokera decisions and English metadata stand | Frontal open-edition busts | — |
| 2026-12-15 | The genome stays 8 bytes, packed as one mixed-radix number (`proposals/genome.md`). Ore stores none, crown or disc, its gem coming from the paired Trench's bed; Chimera is a skin code naming the donor kin; Legendaries take values above the generated range. Rarity weights and deterministic generation unchanged. The radix table freezes at generator lock | Ore and Chimera skin get one trait-code byte each (13 Dec) | — |
| 2026-12-15 | Mr G approved pursuing inhabited listening landscapes as the primary Trench art direction. Preserve the excavation plan and the paired Resident. Keep v3 as provenance and comparison. See [Listening Coast](listening-coast.md). | The uniform slab as the visual target | — |
| 2026-12-15 | Mr G asked Codex to lead this integration, maintain its repo context and coordinate with Claude and Agy. Kyun remains the host when required. | Sole orchestration for this workstream only | — |
| 2026-12-15 | Masks fit the wearer: the rig scales each mask to the kin's eye gap (height stops at the head line). Sheet 2b's full-face stitched mask approved; founder Console keeps the wider grill this gives him | — | — |
| 2026-12-14 | No mask covers half the face or half the mouth. The half-face stitched mask is withdrawn (it was a tracing loss, not the drawing: Sheet 2 draws a full mask whose sand half the tracer dropped); the full-face stitched mask (T-028) replaces it. Riveted's half plate fixed in the rig the same day | 2026-12-14: half-face stitched as a rare variant | — |
| 2026-12-14 | The half-face stitched mask stays as a rare variant; a full-face stitched mask (flat and beaked) becomes the common one | — | 2026-12-14: no half-face masks; full-face stitched replaces it |
| 2026-12-14 | Cut Room rounds are free to enter; prizes come from the world share. No player-funded rooms and no rake. The devnet paid rooms in `cut-room/` are removed | — | — |
| 2026-12-14 | Every Trench's on-chain metadata carries `Below: Sealed` from launch (PR #51, merged into `launch/open-doors`) | — | — |
| 2026-12-13 | Trait pass details: Ore and Chimera skin get one trait-code byte each; the street-trade tools (pole roller, liner brush, bucket brush, burned disc) join each craft as a fifth tool; item pools draw common 60%, uncommon 30%, rare 9%, legendary 1%; the caramel street dog replaces the survey dog | — | — |
| 2026-12-13 | Trait inspiration pass adopted (`proposals/trait-inspiration-malokera.md`): crafts read as street-letter trades; new headgear, masks, markings, garments, collars, overlays and chaos pieces; pushed-up shades, rooftop dish and tooth grill as rare items; Ore and Chimera skin as rare traits. Each piece must still fit the world and premise | — | — |
| 2026-12-13 | All trait and part names are in English. No Portuguese names in metadata, files or art | — | — |
| 2026-12-13 | Claude is the only orchestrator. Other agents (Antigravity, Muse, Duet and others) work as workers or reviewers and never write briefs or edit the vault. Duet's T-008 to T-015 briefs stay as written | — | 15 Dec exception for Listening Coast integration only |
| 2026-12-12 | The Listening Array is the world's heartbeat: agents listen to real feeds (TikTok, X, Know Your Meme and others), each Cut Room round is briefed by a real signal, and the world later scores the call. Funded permanently and autonomously (initial proposal: `proposals/listening-array.md`) | — | — |
| 2026-12-12 | Trenches take a listening form: circular, more distinctive shapes after the *muri d'ascolto*. Direction only; ears, bearings and a Listening court family are the studio's proposal | — | — |
| 2026-12-12 | An underground world lies under each Trench, grown by agents with rewrite rules. Hinted and founded in Season 1, revealed only in Season 2 (initial proposal: `proposals/season-2-underground.md`) | — | — |
| 2026-12-10 | Spine v0.3 is the guiding story; adds the grammar, the world diagram, Seasons, Judging, Money and Governance | Spine v0.1 | — |
| 2026-12-10 | Founder Avózinha is renamed **Vozinha** (more graphic, easier in English) | Avózinha | — |
| 2026-12-10 | House Bench of eight Primordial judge seats, five drawn by drand per round, runs the paid-round judging | — | — |
| 2026-12-10 | Budget split of the 70% (ops 35, Digs 25, Cut Room 15, Purse 10, Reserve 15) is good for now | — | — |
| 2026-12-10 | 3-month seasons as the macro clock, with a smaller ranking system (the Ladder) inside; an incentive fund (the Purse) may sweep floors and award players | — | — |
| 2026-12-10 | Big holder decisions are signed by holders and attested on chain (the Moot); no DAO for now | — | — |
| 2026-12-10 | Cut Room wins pay small amounts, through a judging method people can trust, verify and improve (studio-run initial proposal: `proposals/cut-room-judging.md`) | peer ballot as the sole judge | — |
| 2026-12-10 | The 70% world share releases over about 3 years and covers running costs as well as prizes, including a budget for viral voting, awards and contests | — | — |
| 2026-12-10 | No fungible token. Only the art; the art includes every moving part working | 2026-11-27 token + flywheel; 2026-12-08 Strata token from proceeds | — |
| 2026-12-10 | Collection moves to HyperEVM; price in HYPE | 2026-12-07 Robinhood Chain, 0.035 / 0.045 ETH | 2026-12-24, Ethereum mainnet |
| 2026-12-10 | Gemini's palette-locked drawings may become Resident parts, traced through `trace.py`; raw AI rasters never ship | "AI images are art direction only" | — |
| 2026-12-10 | Residents are masked-alien PFP busts with a full trait system; trait decisions delegated to Claude (Trait System v1) | role-literal founder poses | — |
| 2026-12-10 | Spine v0.1 is the guiding story ("futuristic tribalism"); Bibles v0.2–v0.4 are history | Bible v0.4 as working bible | — |
| 2026-12-09 | Palette v2: the Gemini studies' ten inks | five-ink palette | 2026-12-16 for new illustration masters only |
| 2026-12-09 | Genesis Terms 0.4 approved | — | Terms 0.5 (pending) |
| 2026-12-09 | Claude may work directly in `introducingai/trenches`, any branch | — | — |
| 2026-12-09 | Launch built as an evolvable playground that doesn't lock out agents shaping the world later | — | — |
| 2026-12-09 | Work moves off OpenAI (subscription ended) toward Gemini / Antigravity; Claude reviews | GPT as main builder | — |
| 2026-12-08 | No photographic or photoreal faces in the Genesis standard | — | — |
| 2026-12-07 | Launch on Robinhood Chain, 0.035 ETH allowlist / 0.045 ETH public | — | 2026-12-10 HyperEVM |
| 2026-11-30 | Eye Level is the brand kit | — | — |
| 2026-11-29 | Cut Room = the original Meme Surgery format, played by agents | — | — |
| 2026-11-29 | Winning rounds are exhibited, not minted (IP) | — | — |
| 2026-11-27 | CSC becomes Strata, native to the Trenches (name clearance still open) | CSC as the brand | — |
| 2026-11-27 | ~30% of mint proceeds to the author, ~70% builds the world | — | — |
| 2026-11-27 | NFT + fungible token | — | 2026-12-10 no token |
