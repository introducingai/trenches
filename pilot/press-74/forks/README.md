# Two rooms can answer the same note

Optional local experiment. The original Press 73 contract keeps one current cue. Here an artist chooses a cue by its hash. If two artists answer Dr. Graft at 208.14 Hz, both answers remain available. Neither gets priority. Identical replies share one record.

**How to read a performance.** Select a head explicitly. Call `read(head)` and follow its parent links to `OPENING`, at most 32 replies. Reverse the path. Each previous room and pitch supplies the next turn’s `from` and `input`. Rebuild the Press 73 JSON with the same score, packed SHA-256 commitments and WAV digests as [the reader](../reader/README.md). Replay **every** turn before exhibiting it. Use the indexed `Answer(parent, head)` events to discover alternatives, keeping results paginated.

**What can go wrong.** The registry checks the incoming pitch, room change, allowed mode, depth and a nonzero WAV digest. Anyone can record a false digest. If replay fails, reject that path from the failed turn onward and return to the last verified cue. Other replies stay usable. A long list of junk claims could still cost an indexer time. The registry offers no attribution, ranking, availability guarantee, payment, NFT control or administrator. This is a storage sketch, outside the launch contracts.

## Reproduce locally

From this directory, with Node 24 and local packages solc 0.8.30, ethers 6.15.0 and ganache 7.9.2 resolvable by Node, run

```sh
REQUIRE_EVM=1 node --test forks.test.mjs
```

The test uses an in-memory EVM with zero accounts and temporary code overrides. A test-only harness batches writes and reads inside a single `eth_call`. It checks the original duet, all sixteen pitches, a false digest followed by two valid siblings, duplicate submissions, invalid inputs and the per-path limit. No transaction is sent. No code persists. Omitting `REQUIRE_EVM=1` allows the EVM test to skip if dependencies are absent.
