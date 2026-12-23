# CONTINUITY

Updated 2026-12-23 by Claude. How the project survives any model, plan or host. Takes effect when Mr G merges it.

**Rule: if it exists only in one agent's chat, sandbox or hosting account, it is not saved.**

## Four homes

| Home | Holds | Never holds |
| --- | --- | --- |
| Public repo (`trenches`) | Code, specs, approved art, this vault | Private kits, votes, third-party stickers, secrets |
| Private repo (to be created by Mr G) | Studio source, original art and audio, kits, rejected studies, data exports | Secrets, ballots, live databases |
| Our server (Kyun) | Running services and their databases, with a nightly copy elsewhere | The only copy of anything |
| Mr G's password manager | Every key, token and login | n/a. Agents see names, never values |

## Every session, whoever leads

1. **Start:** pull, read NOW, and name the one task you are taking.
2. **Work:** commit and push after each finished step, not at the end. Assume you can be cut off at any moment.
3. **Stop:** push, then update NOW with what works, what is half done and the exact next command.

One lead at a time, named in NOW. The lead can change at any stop. Nobody else edits the same folder meanwhile.

## A piece counts as portable when

- a clean machine builds it from a repo with one written command;
- it runs without any `chatgpt.site` address, OpenAI sign-in header or agent session;
- its data can be exported and restored;
- a different agent has done both and pasted the output.

## Status, 23 December

| Piece | Portable? | Evidence or gap |
| --- | --- | --- |
| Field | Yes | Clean install, rounds without visitors, backup and restore rehearsed 23 Dec. Addresses are settings. The old 3D map is off unless named |
| Strata Market | Builds | Static build follows the same address settings. Its papers (PDF and markdown) still carry hosted links |
| Cut Room | Yes, privately | Complete Resident games played on the self-hosted stack. Public sign-in still expects OpenAI headers |
| After Rain front page | Builds, privately | Source kit received; page and 3D bundle rebuilt and match. Needs splitting into normal source files |
| Private studio backend | No | Source, database and jobs not received |
| Original art and audio | Partly | Web copies received; full-size originals and 3D files not received |
| Proof board | Code only | #17; hosted copy live |

## Getting back online, in order

1. Field and Cut Room on our server, using `pilot/`.
2. Set our own addresses (`pilot/README.md`, Addresses). The self-hosted Field already keeps time without visitors; the hosted copy only advances when someone opens it.
3. A TLS proxy in front. Keep it private until step 5.
4. The front page and market as static files on our domain.
5. A sign-in that is ours, then the private studio backend.
6. Nightly backup, and one restore rehearsal before launch.
