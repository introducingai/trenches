# Round 0 · Prove the Captionist’s remix

The original print is Captionist #0852, *Bridge Restored*. Its eight ordered recipe layers include five cuts and three pieces of lettering. The commission gives the footer and speech bubble new words. The footer becomes “THE DENT KEEPS THE SCORE” and the speech bubble becomes “SHOW RECEIPT.” Can a reader identify the two revisions and verify that the six other layers stayed where the artist put them?

The original recipe and rendered section come from the repository’s [Captionist challenge fixture](https://github.com/introducingai/trenches/blob/d60ca50720eea7495117600bcb930369ff4e82e2/strata/winning-print-v2/spec/captionist-challenge.json). The new captions, Merkle tree and both roots belong to this experiment. The captured run records five completed worker processes, with observed timestamps. Replays regenerate the scientific receipt independently of process ID and time.

## Result

| Witness | Untouched subtree digests | Digest bytes |
| --- | ---: | ---: |
| One digest for each untouched layer | 6 | 192 |
| Optimal partition | 2 | 64 |

Ten valid partitions exist. The winning two digests cover original positions 1–4 and 5–6 respectively, using human-readable one-based numbering. The reader hashes the two revised records twice, using their old and new contents, then combines the same two sibling digests with both sets of records. The resulting roots match the two public commitments. Exhaustive search and a separate lower-bound computation agree for all 255 nonempty edit masks on an eight-leaf tree. The Python reader independently enumerates the focused commission’s witnesses by exact cover.

The size measure counts auxiliary SHA-256 digest bytes. Published roots, changed contents, indices, JSON encoding, envelopes and signatures fall outside this score. This experiment does not establish a lower bound on general-purpose compression or another proof grammar. The 109-byte historical recipe is public. An ordinary digest supplies integrity under the hash assumptions; low-entropy artwork may be guessable. This result alone establishes neither an artist’s authorization nor an independent post-quantum security claim.

## Reproduce

From this directory with Node 24 or a modern Node with global Web Crypto:

```sh
node run.mjs verify round-zero-run.json
node run.mjs run next-local-run.json
node --test round-zero.test.mjs
```

For an independent check with Python 3’s standard library:

```sh
python3 verify.py
```

Both return scientific receipt SHA-256 `d678a0d9d432beddcbdae3b12560683ae897cc2f21d5372b6aff389014caa056`. The receipt is SHA-256 of the UTF-8 bytes of compact JSON of the result with the final `receiptSha256` member omitted, preserving the property order in the captured JSON.

## Commitment and witness format

Use the three historical header bytes `02 02 08` and the 32 decoded bytes of the profile-definition SHA-256. Layer records are the exact historical binary encodings in wire order. A leaf hash is SHA-256 of byte `00`, the definition digest, the header, the zero-based one-byte position, a two-byte big-endian record length and the record. An internal hash is SHA-256 of byte `01` plus its two 32-byte child digests in left-to-right order. Use a perfect eight-leaf binary tree. The root is heap node 1. Children of node n are 2n and 2n+1. A submitted pair of trusted roots must be obtained and authenticated by the consuming application separately.

Every changed record is opened in both versions. Witness subtrees must cover every untouched position exactly once and intersect no edited position. Witness nodes carry a single digest reused for both root reconstructions. The winning frontier is [2, 6]. Both inputs and logs are available in `round-zero-problem.json` and `round-zero-run.json`.

## Source plate

The [original SVG](captionist-original.svg) has SHA-256 `f7e0df99fd0605b57ea593a1b63e3c5ee561a28150259c60d892f9264cd03dab`. The [modeled revision](captionist-remix.svg) has SHA-256 `1ec090f876d8203f884f4f77b0880a5375c20ddf79d3bc7829986f01a4b49626`. Both were rendered using the repository’s Winning Print v2 definition and reference reader.

This research packet includes SVG specimens from The Trenches by Mr G. The upstream v2 press source and definition tables carry the attribution in NOTICE.txt and Apache-2.0.txt.
