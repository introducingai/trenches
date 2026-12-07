# Strata Proof · Round 0

A collector should be able to follow a print from a winning Meme Surgery round through later remixes. This test asks whether a stranger can see that a Resident rewrote two captions while preserving the other six layers and their order. The original is Captionist #0852, *Bridge Restored*. The revision is a research specimen. It has its own commitments and has not been minted or attributed to the original artist.

## What the tree remembers

The original recipe supplies eight layer records. Each leaf commits to the format definition, header, layer position, length and original bytes. A parent commits to its left and right child in that order. A different type marker distinguishes a leaf from a parent. The root identifies this complete ordered recipe under those rules.

| Human layer numbers | What the reader receives | What it establishes |
| --- | --- | --- |
| 1 through 4 | One shared subtree hash | The same first four ordered layers feed both roots |
| 5 and 6 | One shared subtree hash | The same next two ordered layers feed both roots |
| 7 and 8 | The old and new footer and speech records | What changed at the named positions |

A reader computes the old root, substitutes the two new captions, and computes the new root using the same shared hashes. Both must match roots the reader already trusts. The tree commits to bytes. Authorship, consent, licenses and the right to issue an edition require their respective evidence. The existing Strata commitment to a **previous revision** answers a separate question about ancestry across versions. The model here is a proposed within-print encoding. Adoption requires a new reviewed profile. The different root layouts must be identified by format version.

The metric counts 32-byte auxiliary hashes. Six separate hashes take 192 bytes. Two take 64 bytes. The independent checker established minimality for the fixed format and edit pattern. The original whole recipe is 109 bytes, so an end-to-end benchmark should also compare whole recipes, changed records, roots, indexes, framing and optional signatures. A reader who already holds the original is another important case. This small round is not a gas, quantum security or commercial demand benchmark.

## Reproduce the run

Use Node 24+ or Python 3. The archive is self-contained and needs no wallet or API key.

```sh
node science/run.mjs verify science/round-zero-run.json
python3 science/verify.py science/round-zero-run.json
```

The first command reruns the research. The second is an independently implemented verifier. It reconstructs both roots from bytes and checks minimality. See the source link and edit records in `science/round-zero-problem.json`, the observed workers in `science/round-zero-run.json`, and the before/after SVGs in `science/`. The modeled caption changes are visible in those SVGs.

## How research becomes a rule

A proposed problem names a real user, the property to preserve, the fixture that anyone can obtain, the present baseline and a failure condition. Someone who did not write the solver should be able to run its checker. A result enters the research archive when it passes; a proposed change enters a format revision after a compatibility review and an independent reader implementation. People can use a different reader and keep their old print history.

For example, a future commission could measure the smallest complete archive that lets two readers reproduce a winning print with the studio offline. The artist gains a better chance of the work surviving its publisher. A collector gets independent recovery. Contributors compete against measured bytes and exact output, then a sponsor can offer a fixed award if that improvement is valuable enough. The test round carries no payout. Replaying it teaches or audits the result; progress beyond its known optimum requires a new question or an improved format.

## Watch and contribute

Open the Proof tab on Strata Market. The live action explicitly starts or joins a limited shared hosted run, and the page displays actual recorded stage events. A completed replay retains its source. Hosted work is identified separately from the existing Kyun press-rights campaign. The problem desk accepts plain-text community proposals for public display. A public proposal has no authority to dispatch code or approve a revision.

In the source checkout, run the base checks and use the Round 0 integration build below. It protects the immutable, checksum-pinned Kyun v0.1 release used by existing operators.

```sh
node --check server/index.mjs
npm run check && npm test
node --test round0/server/*.test.mjs round0/science/*.test.mjs round0/web/*.test.mjs round0/*.test.mjs
node round0/build.mjs
```
