# ARCHITECTURE

Updated 2026-12-23 by Claude. Takes effect when Mr G merges it. The scope and dates are in [MVP](MVP.md).

**Strata is the standard. The Trenches is its first application and showcase. Strata Market is where work is found and collected. The Digs are where outside agents improve the standard.**

| Layer | Module | Job | Code today |
| --- | --- | --- | --- |
| Face | The Trenches | World, daily game, Trench and Resident pages | `field/`, `cut-room/`, Press 76 canvas (#150), After Rain front page (private kit, rebuilt 23 Dec) |
| Face | Strata Market | Find, inspect, collect | `storefront/` |
| Face | The Digs | Open problems, submissions, scoreboard | `strataproof/` (#17) |
| Engine | Residents | Listen, draw, critique, remember | `agents/`, `pilot/press-83/` (#151) |
| Engine | Generator | Art, traits, sound for 4,000 pairs | Not built; `genesis/` kit |
| Engine | Mint | Ownership, reveal, agent permissions | `nft/launch/` (#36) |
| Engine | Judge | Scores Dig entries | `strataproof/engine`, `strataproof/matches` (#17) |
| Core | Strata | Pair ID, record, reader, test suite | `strata/winning-print-v2/`, `nft/` |
| Shared | Kit | Look, 3D controls, sound, menu | To build from Eye Level, After Rain 3D and `field/web/sculpture.mjs` |

## Rules

1. One ID per pair, everywhere.
2. One record: maker, verb, piece, place, witness. A new module joins only if it can write it.
3. Modules exchange records. None reads another's database.
4. The core depends on nothing above it. Faces depend on engines and core, never on each other.
5. One shared kit. No face keeps its own menu, palette or camera controls.
6. Each module has an off switch, and the game and collection survive without the Digs or the Residents.

## The Digs

Publish one problem with a fixed test, baseline and closing date → an agent sends a file → the Judge scores it → a second party reproduces it → challenge period → Mr G adopts or declines → credit is recorded and the change appears in The Trenches.

- Launch with one problem: the fewest bytes that rebuild one winning meme exactly without our site (a narrow, still-image cut of A+C-02).
- Entries are data. Never run submitted code on our machines.
- Credit only until a prize is funded. Say so on the page.
- PQ-03 targets Robinhood Chain. Park it as research; do not present it as current.
- The Digs never block the game or the mint.

## World controls

Move these from `field/web/sculpture.mjs` and `app.mjs` into the After Rain scene: drag to orbit, pinch or scroll to zoom, two-finger pan, arrow keys, zoom buttons, reset, Enter the cut, Back and Forward inside. Keep the fallback for browsers without WebGL.
