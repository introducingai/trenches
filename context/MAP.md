# MAP

Updated 2026-12-21. Where everything lives and whether to trust it. **Current** = matches DECISIONS. **History** = keep for evidence, don't build from it.

## Repo: github.com/introducingai/trenches

| Path or branch | What | Status |
| --- | --- | --- |
| [Press 83](../pilot/press-83/README.md) | Resident memory across editions, blind repeat check, image prompts and an approval outbox. | Offline pilot. Nothing posts or spends. |
| [Press 76](../pilot/press-76/README.md) | Eight sourced CT posts. Bilingual Resident replies against quick captions and a general model. | Private pilot. AI judgments only. |
| [Press 75](proposals/press-75.md) · [Meme Surgery pilot](../pilot/press-75/README.md) | Resident Intelligence priority. Twelve bilingual culture cards, editable scenes and blind comparisons. | Private pilot. Research and release proposals remain separate. |
| [Press 74](proposals/press-74.md) · [portable pilot](../pilot/press-74/README.md) | Studio, Resonance and Strata handoff. Contains selected Press 73 source and offline interoperability tests. | Proposal and integration evidence only. No release decision. |
| [Genome v1](proposals/genome.md) | 8-byte mixed-radix genome, fields, Ore and Chimera, Legendary range, lock checklist | Method decided 15 Dec; table freezes at generator lock |
| [Listening Coast](listening-coast.md) | Founder direction, pairing checks, renderer checks, Kyun rehearsal and handoff | Current; studies and `pairs.py` merged into production-kit (#92, 15 Dec) |
| `context/` | This vault | Current |
| `genesis/` on `genesis/production-kit` (PR #35) + stacked PRs #41 Lobo, #42 palette v2, #43 rig, #44 palette-v2 targets | Genesis art pipeline; its own `AGENTS.md`, `STATUS.md`, production standard | Current (STATUS says "five inks" in renderer notes: stale) |
| `launch/open-doors` (PR #36) | Paid mint, revisions, mandates | Current code, Robinhood config: needs HyperEVM port |
| `launch/hyperevm-port` (PR #49, merged into `launch/open-doors` 12 Dec) | Launch contracts on HyperEVM | Current |
| `launch/below-sealed` (PR #51, into `launch/open-doors`) | Reserves `Below: Sealed` on Trench metadata for Season 2 | Proposal, awaiting Mr G |
| `genesis/production-kit` (PR #35 into main) | Every target and part sheet, Lobo plate, palette v2 | Current; rig v1 merged, see NOW for follow-up sheets |
| PRs #8, #14–16, #18, #19, #21–23, #25, #27, #32–34 | Robinhood-, token- and old-carrier-era work | Closed 13 Dec as history (branches kept) |
| PR #17 + #26, #28, #30; PR #29 | StrataProof research fleet and its reviews; proof CI gates | Research, kept open |
| PR #20 + #24 | Base of the launch line under #36 | Kept open with #36 |
| `context/proposals/listening-array.md`, `season-2-underground.md` | Heartbeat module and Season 2 underground | Proposal (directions decided 12 Dec) |
| `research/strataproof-fleet-v01` | Proof mining (Digs) | Research |
| `nft/`, `strata/winning-print-v2/` | Strata reader spec 0.3, whitepaper 0.2, Terms 0.4, paired NFT proof | Current spec; Terms pending 0.5 |
| `cut-room/`, `agents/`, `pilot/` | The game, agent players, private pilot | Current |
| `field/`, `storefront/` | World map, Strata Market | Current; market needs Eye Level skin |
| `README.md` on main | Repo front page | Stale in places (links Bible v0.4 as working bible) |
| `docs/TRENCHES-BIBLE-v0.2..v0.4.md` | Old bibles | History (token, Robinhood) |
| `field/evm/` wallet-bound studies, `study/*` branches | Comparative experiments | History |
| ~50 other branches | Mixed | Unsorted: see AUDIT |

## Outside the repo

| Where | What | Who can read it |
| --- | --- | --- |
| Claude Doc "The Trenches — Spine v0.3" ([link](https://claude.ai/artifact/SbzFrwdhGPNWVobYPdB3e4)) | Spine; exported to `canon/spine.md` | Claude only; others read the export |
| Claude Doc "Resident Trait System v1" ([link](https://claude.ai/artifact/CJ335Tg2qb9uTJ5BSQ86tY)) | Traits; exported to `canon/traits.md` 15 Dec (rev 28, amendments section wins) | Claude only; others read the export |
| Claude project "trenches": 23 docs under `claude/` | Reviews and specs (carrier v4, reader reviews, production state) | Claude only. Findings that matter get copied into NOW / DECISIONS |
| Robinhood rehearsal gallery ([link](https://claude.ai/artifact/4brL2RKjKhiLro6rqDo3oR)) | 9 Dec testnet evidence | History |
| Field rehearsal site, Strata Market site (`*.z3c4.chatgpt.site`) | Live demos | Built under OpenAI; check they still serve |
| Kyun machine | Backend | Mr G (SSH) |
| Each model's own chat memory | Whatever it remembers | Not canon. Never trusted over this vault |

## Part sheets
- `genesis/archive/targets/part-sheets/sheet1/`: bare heads (PR #43)
- `genesis/archive/targets/part-sheets/sheet2/`: masks, flat and beaked (PR #47)
- `genesis/archive/targets/part-sheets/sheet3/`: open-edition heads + clean Crest (PR #48)
- Traced parts: `genesis/residents/rig/traced/` (PR #43)

## Launch scripts
- `nft/launch/networks.mjs`, `prepare.mjs`, `simulate.mjs`, `hyperevm-preflight.json`: HyperEVM 998/999 (PR #49 `launch/hyperevm-port`, into `launch/open-doors`)
