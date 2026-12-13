# MAP

Updated 2026-12-13. Where everything lives and whether to trust it. **Current** = matches DECISIONS. **History** = keep for evidence, don't build from it.

## Repo: github.com/introducingai/trenches

| Path or branch | What | Status |
| --- | --- | --- |
| `context/` | This vault | Current |
| `genesis/` on `genesis/production-kit` (PR #35) + stacked PRs #41 Lobo, #42 palette v2, #43 rig, #44 palette-v2 targets | Genesis art pipeline; its own `AGENTS.md`, `STATUS.md`, production standard | Current (STATUS says "five inks" in renderer notes: stale) |
| `launch/open-doors` (PR #36) | Paid mint, revisions, mandates | Current code, Robinhood config: needs HyperEVM port |
| `launch/hyperevm-port` (PR #49, merged into `launch/open-doors` 12 Dec) | Launch contracts on HyperEVM | Current |
| `launch/below-sealed` (PR #51, into `launch/open-doors`) | Reserves `Below: Sealed` on Trench metadata for Season 2 | Proposal, awaiting Mr G |
| `genesis/production-kit` (PR #35 into main) | Now holds every target and part sheet (Sheets 2–5, Gemini sheets) | Current; #41 → #42 → #43 (Lobo, palette v2, rig) stack on it, waiting for the T-024 review |
| PRs #8–#34 (2–8 Dec) | Robinhood- and token-era work (Codex/GPT) | History: don't merge; close when Mr G agrees |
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
| Claude Doc "The Trenches — Spine v0.1" ([link](https://claude.ai/artifact/SbzFrwdhGPNWVobYPdB3e4)) | Spine; exported to `canon/spine.md` | Claude only; others read the export |
| Claude Doc "Resident Trait System v1" ([link](https://claude.ai/artifact/CJ335Tg2qb9uTJ5BSQ86tY)) | Traits; exported to `canon/traits.md` | Claude only; others read the export |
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
