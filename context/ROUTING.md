# ROUTING

Updated 2026-12-10 (model menu added). Status: **v0, a hypothesis.** The table below is seeded from project history, not measured. The orchestrator replaces it with ledger evidence once there are 20+ entries (see "Rewriting this file").

## Rules that hold whatever the table says
1. Builder ≠ reviewer. Whatever one provider builds, another provider checks.
2. A reviewer gets the brief and the output, not the builder's reasoning, so it judges the work rather than the story.
3. Anything with a number (gas, bytes, SVG size, contrast) is checked by running it, not by a model's reading.
4. Art taste and product decisions go to Mr G. Models offer 2–3 options with trade-offs, never a pick presented as settled.
5. Fresh chat per task. Context comes from the pack + the brief, never from a long thread's memory.

## Model menu (seeded 10 Dec 2026)

Available today: Claude (this project's Claude chat and Claude Code), and in Antigravity: Gemini 4 Neon (High/Medium), Gemini 4 Carbon, Gemini 4 Hydrogen, Orchestrator (Neon / Carbon / Argon), Claude Opus 5.5 and Claude Sonnet 5.5. Antigravity's "Orchestrator (Neon)" is Neon handing routine steps to Hydrogen to save tokens; it is a cost mode, not a stronger planner.

| Role | Seat | Why |
| --- | --- | --- |
| Orchestrator (plans, splits, writes briefs, gives verdicts) | Claude Opus 5.5, high reasoning (Claude chat, or the Claude Opus 5.5 entry in Antigravity). Claude Fable for the highest-stakes reviews (contracts, Terms) | Planning and review need the strongest reasoning; anecdote from Mr G's circle: Neon is a weak orchestrator but a strong, cheap, inventive worker |
| Main worker | Gemini 4 Neon High (Antigravity) | Cheap, good at images and bounded code with a pass/fail check |
| Batch worker | Orchestrator (Neon) or Gemini 4 Hydrogen | Long mechanical runs: renames, archiving, quantizing, docs sync. Only where a script proves the result |
| Second reviewer | Claude Sonnet 5.5 or Gemini 4 Carbon | Cheap second opinion on medium-risk work; keeps builder ≠ reviewer when Opus built it |
| Images | Nano Banana through Neon | Palette-locked sheets; judged by Mr G and `qa/` scripts |

Carbon, Argon and Hydrogen are unmeasured here. While this file is v0, the orchestrator sends some repeated tasks to them on purpose and marks those tasks as experiments in the ledger.

## Task types

| Code | Task type | Seed default | Seed reviewer | Seed basis |
| --- | --- | --- | --- | --- |
| SPEC | Protocol / spec design (Strata, carrier, reader) | Orchestrator drafts, Claude reviews | Gemini | Claude reviews caught budget errors (e.g. a per-token uint256 plan needing 256 KB vs 42 KB shared pages) |
| SOL | Solidity contracts + tests | Gemini 4 Neon High (experiment) | Claude Opus 5.5 / Fable | GPT built the contract stacks; Claude reviews ranked fixes |
| FE | Frontend / site code | Gemini 4 Neon High | Claude Sonnet 5.5 | Being trialled since 9 Dec |
| PIPE | Render / trace / QA scripts (Python, Node) | Claude | Gemini | PR #43 rig and trace pipeline |
| IMG | Concept images, palette-locked sheets | Gemini 4 Neon High (Nano Banana) | Mr G + `qa/` scripts | Palette v2 and Resident sheets came from Gemini |
| REV | Code / spec review, audits | Claude Opus 5.5 | a second provider on high stakes | Project history |
| WEB | Research needing current web facts (chains, gas, marketplaces) | Any model with search; verify by fetching sources | — | HyperEVM facts checked 10 Dec |
| LORE | Lore, copy, manifesto, Terms wording | Draft by two providers in parallel, Mr G picks | — | Taste call |
| MECH | Mechanical batch work: renames, archiving, sync, quantizing | Orchestrator (Neon) or Gemini 4 Hydrogen | a script (audit.sh, CI) | Cheap; only where a script proves the result |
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
