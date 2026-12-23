# Trenches context vault

The shared memory for every model and person working on The Trenches. **If it isn't in this folder, it isn't decided.** Chats are disposable; this vault is the record.

Open this folder as an Obsidian vault. It is also plain markdown in the repo, so Claude Code, Antigravity, Gemini CLI and Codex read it directly. For a chat that can't read the repo (T3, a web chat), run `./pack.sh` and attach `dist/trenches-pack.md`.

## Read order

| # | File | What it answers | Size target |
| --- | --- | --- | --- |
| 1 | [NOW](NOW.md) | Where are we this week, what's next, what's blocked | 1 page |
| 2 | [LOCKED](LOCKED.md) | Rules nobody reopens without Mr G | 1 page |
| 3 | [DECISIONS](DECISIONS.md) | What was decided, when, and what it replaced | grows; top 15 matter |
| 3b | [MVP](MVP.md) · [ARCHITECTURE](ARCHITECTURE.md) · [CONTINUITY](CONTINUITY.md) | How any agent can take over; what ships by 22 January, and how the modules fit | 1 page each |
| 4 | [GLOSSARY](GLOSSARY.md) | What our words mean | lookup |
| 5 | [MAP](MAP.md) | Where every doc, branch and site lives, and which are stale | lookup |
| 6 | [canon/](canon/) | The Spine (why) and the Trait System, exported from Claude Docs | long |

Working files for the multi-model setup:

- [ORCHESTRATOR](ORCHESTRATOR.md): the prompt for the model that splits and hands out work
- [ROUTING](ROUTING.md): which model gets which kind of task, and why
- [HANDOFF](HANDOFF.md): the brief a worker gets and the report it returns
- [ledger/](ledger/): one line per delegated task, the evidence ROUTING is built from
- [AUDIT](AUDIT.md): the weekly check that keeps all of this true
- [proposals/](proposals/): designs waiting for Mr G; not canon until a DECISIONS row says so

## Who writes what

| Who | Can edit | Must not |
| --- | --- | --- |
| Mr G (Zeca) | everything; the only source of decisions | — |
| Orchestrator | NOW, MAP, ROUTING, ledger; proposes lines for DECISIONS and LOCKED | record a decision Mr G did not make |
| Codex (Listening Coast lead) | integration status, shared memory and handoff for this workstream at Mr G’s request | decide release, edit unrelated canon or replace the wider queue |
| Worker models | nothing here directly | edit canon; they return a `PROPOSED CANON` block in their report instead |

Every edit to NOW, LOCKED or DECISIONS changes the date at the top of that file.

## Spine vs vault

The Spine (canon/spine.md) says **why**: the thread, cosmology, doctrine, fragments. The vault says **what is true now**: state, decisions, locks, where things are. A model needs both, which is why the pack includes both.

## Keeping it in sync

- Obsidian on your machine, with the community plugin **Obsidian Git** set to pull on open and commit + push every 10 min. Branch: `context/vault` until merged, then `main`.
- Claude Docs stay the editing surface for the Spine and Trait System. After you change one, export it (⋯ → Export → Markdown) over the file in `canon/`. AUDIT checks the dates.
- Run `./audit.sh` before you pack: it lists every file in the repo that still states something DECISIONS has superseded.
