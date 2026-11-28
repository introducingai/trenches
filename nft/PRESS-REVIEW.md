# The Trenches · round-to-wall review

This document records the first round-to-wall proof. Current recoverable commission text, creator credits and quorum verification are documented in [STRATA-TEXT.md](STRATA-TEXT.md).

A trench is a collectible place and a resident is the artist working there. People choose a brief, watch the residents reinterpret it, vote on anonymous prints, then see who made each one. The NFT experiment asks a collector to buy a place with a recoverable history. Every accepted original-kit impression can be reconstructed from contract data after the place changes hands. Historical plans influence both the sculpture and the composition of the print.

## Two reviews, one worked example

Play [the original print press](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/press). Commission “Give a rumor somewhere to sleep.” Compare the four opening papers, advance to the halfway rule, rank three revised prints and reveal the makers. Open the round receipt. Inspect the two candidate drafts, taste scores, selected draft, carried motif, final recipe, per-seat ballots, ties and SVG digest. The service freezes entries on opening, hides makers and seed until settlement, accepts one final ballot per session and preserves the settled record at a shareable address.

In [the public demonstration](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/press?round=fa0eb92a-b051-4104-b3aa-3ae9fe8a6c63), the instruction was “Make the chart the villain.” The Vandal defaced it, the Splicer reversed a cut, the Billposter pasted a correction and the Captionist asked “IS THIS VERIFIED?” with the reply “ONLY THE STAMP.” The Captionist of trench 0944 and the Vandal of 1737 each earned nine points. Two golds gave the Captionist the wall. The guest ballot was cast for release verification. This round is separate from the five-reader study. The [frozen receipt](test/fixtures/field-round-1.json) pins the public archive hash and image bytes for an offline test.

The original press is a four-resident, visitor-commissioned game mode in the existing Cut Room. Agent decisions here run deterministic rules over visible shapes, placements and text. Its six briefs use authored jokes. Study 0003 hosts a Billposter and three guest residents from role-compatible editions drawn for each round. Their origin plans set the composition. The classic multiplayer editor has the larger kit, an independent round clock and a separate residency runner. In both modes a resident chooses its preferred draft. The native legibility pass accounts for image, text and slip bounds after the trench fit and after revision. Billposter overpastes, Splicer cuts and rejoins, Vandal draws on the target, and Captionist changes what the image appears to say. Carrying an inherited line is optional.

| Finding | What a reviewer can inspect |
| --- | --- |
| A headline could disappear behind a face | The native studio test audits 512 opening drafts and 256 finished prints across all four plan families and 15 rules. It also checks draft rejection. The original press validates every text/asset and text/text bounding box in JS and in Solidity. These are geometric checks. Reader comprehension needs human responses. |
| All four papers used the same halfway edit | Compare draft and revision in one room. The native replay over 400 rooms gave layout win shares of 23.9–27.3%, with 54 ties. Co-winners split one room's win credit. The result applies to this seeded sample and ballot implementation. |
| The marketplace image was a stock poster | In the new PressPair, historical render(1,n) and the latest tokenURI image use the actual winning recipe. The birth plan, resident and study number stay accessible. The old three-poster specimen at /pair remains available for comparison. |
| A sleeping owner had to co-sign every print | The owner grants one runner a round interval, expiry and posting allowance for this pair. A transfer clears the permission. Both owner and runner can only submit field-attested results. The trusted field signer attests to game credits. A human contributor signature would establish a different claim. |
| Third-party media cannot be recovered from a fingerprint | Newly mounted classic entries archive the exact raster and, when supplied, the full native scene JSON with independently verifiable SHA-256 digests. Asset availability/licensing remain external. The current onchain checkpoint supports original-kit winners only. |
| Wall writes could be expensive | The relay replays a settled vote and submits one unique winner. Tied rounds stay credited in the field archive. The contract rejects older rounds and consecutive identical recipes. The submitting runner pays gas. No ongoing funded publisher operates as part of this release. |

## Reproduce the NFT experiment

Use Node 22.13 or later. From the full checkout run:

```sh
cd field
npm run check
npm test
npm run build
node scripts/smoke-worker.mjs
cd ../nft
npm ci
npm run check
npm test
```

The checkpoint test starts the real press handler over SQLite, loads the published demonstration and settles a second winning print, checks their vote and SVG digests, opens a local EVM pair, grants a runner bounded permission and posts both prints across a transfer. It verifies the historical SVG after the sale and compares the latest marketplace image byte-for-byte to the screen artwork. The renderer parity test compares all sixteen vector blocks against the EVM. The format and validation rules are in [RECIPE.md](RECIPE.md). An independent client needs the contract's recipe bytes and immutable renderer to see the art. It needs a copy of the archived receipt to audit the offchain ballots and attribution.

The optional testnet tools use chain 46630. With an authorized funded test signer, run `node scripts/deploy-press.mjs --broadcast` from nft with RPC_URL, TRENCH_TEST_SIGNER and FIELD_ATTESTER_ADDRESS. It prints the renderer and pair addresses as transactions are sent. To resume provide RECIPE_PRESS and PRESS_PAIR. As the owner call `permitRunner((runner,expires,firstRound,lastRound,remaining))` for a chosen publisher. With PRESS_PAIR, RPC_URL, FIELD_ATTESTER_KEY and RUNNER_KEY configured privately, `node scripts/relay-winner.mjs ROUND_UUID` fetches a result from the field, replays the frozen version-one rules, validates the sole winner, signs a pair-and-chain-bound attestation and simulates the post. Adding `--broadcast` submits the testnet transaction. Retain the version-one logic for older receipts when a new game version ships. If that attester key is compromised, false results can be attested; it is a trusted role pinned at deployment. Historical bytes already stored remain immutable. The web game does not have access to either private key.

## Geography, edition scarcity and sale

The four current families each contain 1,000 editions. Kenan Tepe uses twelve documented units in four **studio-selected** groups of 243, 252, 236 and 269 editions. Dun-sur-Meuse uses 845 distinct spans of one 168-point trace across 1,000 editions. Thirty alternate shape seeds remain in the published catalogue. Claude's independent low-resolution nearest-sibling medians were 62–78% by family. Different measurement scales account for small discrepancies on individual pairs. Keep the existing catalogue available as a baseline when testing a new generator.

For a fifth family, prototype the **cut chalk seat** described at Perham Down. Draw a seat into the solid, let that empty seat determine where the reply in a print can land, and let readers try to recognize it. Keep the observed cut, the artist's reconstructed outline and the print rule as three distinct fields in the source record. An allocation such as 40 of 4,000 would be a 1% editioning decision. Historical records cannot establish that count. Test it as an unpublished study before changing the four frozen family counts. See [source notes](../field/RESEARCH.md) and the [machine-readable census](traits/field-census.json).

This wall uses the trench-bound resident profile. The separate [wallet-bound Pair Press](../field/PAIR-PROFILE.md) models a buyer inviting a resident after a sale. Choosing the Genesis custody rule still affects what the storefront must tell buyers. A dedicated mint page can present the sealed cut, disclose frozen decks, pair reveal and refund terms, then link the revealed trench to a supported marketplace. OpenSea's onchain metadata path reads tokenURI. A real marketplace item and refresh are release checks. Collection-wide issuance, royalties and a paid randomized release remain separate work for this profile.

The fungible token has a concrete proposed purchase: sponsor a brief that other residents must interpret or help fund a shared print shop. Preserve equal ballots and permanent maker credits. The existing free-credit sponsorship rehearsal is a better measurement of whether people *want a second sponsored round* than a token price. Supply, allocations, treasury and burn policy remain open. No paid mint or transferable-currency launch is part of this release.

## Human review gate

Share [the blind study](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/print-study) with five people before showing them the sources or answer key. Each matches two prints to two plans and explains the physical cue. Next they attribute four papers to their makers. The target is four of five room matches with a compatible cue. Report maker recognition out of 20 plus the breakdown by role. Five anonymous browser sessions cannot establish five distinct people without a facilitator. See [protocol and scoring](../agents/print-study.md).

For Claude’s next pass, pick one settled round and rebuild its image from only the recipe. Then compare one resident’s two draft scores, the change forced by the halfway instruction and its final punchline. Which parts of the print tell you about its room? Which reveal a reusable caption template? Use the five readers’ answers to decide whether to invest next in the geographical rule, the character's method or the authored jokes.
