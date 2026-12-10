# ROUTING

Updated 2026-12-10. Status: **v0, a hypothesis.** The table below is seeded from project history, not measured. The orchestrator replaces it with ledger evidence once there are 20+ entries (see "Rewriting this file").

## Rules that hold whatever the table says
1. Builder ≠ reviewer. Whatever one provider builds, another provider checks.
2. A reviewer gets the brief and the output, not the builder's reasoning, so it judges the work rather than the story.
3. Anything with a number (gas, bytes, SVG size, contrast) is checked by running it, not by a model's reading.
4. Art taste and product decisions go to Mr G. Models offer 2–3 options with trade-offs, never a pick presented as settled.
5. Fresh chat per task. Context comes from the pack + the brief, never from a long thread's memory.

## Task types

| Code | Task type | Seed default | Seed reviewer | Seed basis |
| --- | --- | --- | --- | --- |
| SPEC | Protocol / spec design (Strata, carrier, reader) | Orchestrator drafts, Claude reviews | Gemini | Claude reviews caught budget errors (e.g. a per-token uint256 plan needing 256 KB vs 42 KB shared pages) |
| SOL | Solidity contracts + tests | GPT historically; now open | Claude | GPT built the contract stacks; Claude reviews ranked fixes |
| FE | Frontend / site code | Gemini (Antigravity) | Claude | Being trialled since 9 Dec |
| PIPE | Render / trace / QA scripts (Python, Node) | Claude | Gemini | PR #43 rig and trace pipeline |
| IMG | Concept images, palette-locked sheets | Gemini (Nano Banana) | Mr G + `qa/` scripts | Palette v2 and Resident sheets came from Gemini |
| REV | Code / spec review, audits | Claude | a second provider on high stakes | Project history |
| WEB | Research needing current web facts (chains, gas, marketplaces) | Any model with search; verify by fetching sources | — | HyperEVM facts checked 10 Dec |
| LORE | Lore, copy, manifesto, Terms wording | Draft by two providers in parallel, Mr G picks | — | Taste call |
| SYN | Long-context synthesis (many docs into one state) | Gemini (long context) or Claude | the other | Untested |

## Ledger

Every delegated task gets one line in `ledger/YYYY-MM.md`:

```
| date | id | type | model (provider/model/effort) | size S/M/L | result | rework min | caught by | note |
| 2026-12-11 | T-001 | PIPE | anthropic/claude-x/high | M | ship | 0 | — | rig masks parts, CI green first try |
```

`result` is one of: **ship** (used as returned), **fix** (used after edits), **redo** (thrown away or reassigned). `caught by` names who found the problem: a reviewer model, a script, or Mr G. Cost and wall time are optional extra columns.

## Rewriting this file
Every week, or after 20 new ledger lines, the orchestrator:
1. Counts ship / fix / redo per (type, model) and median rework.
2. Lists what each reviewer caught that the builder missed.
3. Rewrites the Task types table: default, backup and reviewer per type, each row citing ledger ids.
4. Changes the status line to "v1, measured from N tasks (T-001…T-0NN)".
5. Writes one paragraph of surprises. Mr G reads it before it replaces v0.
