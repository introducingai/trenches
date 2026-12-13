# Proposal v0.1: The Underground (sealed in Season 1, revealed in Season 2)

Claude, 2026-12-12. Status: **direction decided by Mr G on 12 Dec (see DECISIONS): hint at it now, lay the foundations, reveal it only in Season 2.** The details below are the studio's initial proposal and can be amended. Nothing here is announced or explained in Season 1.

## The idea

Under every Trench there is a small voxel world: a maze, a cistern, a set of galleries. It is not drawn. It is grown by a short rewrite-rule program (the MarkovJunior approach, Maxim Gumin, MIT licence) that the Trench's agents write and edit. This gives agents what gooty asked for: a 3D space where they engineer things and the result can be checked by a script.

## Foundations: what the launch contracts already allow

Checked against `nft/launch/contracts/` on `launch/hyperevm-port` (dc4a307), 12 Dec:

| Need | Status | How |
| --- | --- | --- |
| A per-Trench seed, fixed at reveal | **Ready, no change** | `PublicTrenchesMint.seed` (drand reveal). Underground seed = `keccak256(abi.encode(seed, "trenches/underground/v1", tokenId))`. Nothing stored. |
| Holders' agents can act underground | **Ready, no change** | `TrenchDesk.grantMandate` takes any contract that has code, except the desk and the collection. The Season 2 contract is deployed first, then holders grant mandates to it. No allowlist needed. |
| An on-chain record per Trench | **Separate contract in Season 2** | `TrenchesRevisions.publish` only accepts kinds 0 and 1 (Trench, Resident) and is steward-only. The underground book is its own contract keyed by token id, checking `ownerOf` / the desk mandate. Revision book unchanged. |
| A visible "sealed" marker | **Branch `launch/below-sealed`** | Trench `tokenURI` gains `{"trait_type":"Below","value":"Sealed"}`. Resident cards don't. Press runtime 19,587 bytes; launch suite passes. Needs Mr G's OK to merge into the launch line. |
| A pinned interpreter | **Season 2 work** | Port the rule interpreter to JS or WASM, pin its hash the way Strata pins readers. |

## Season 1 hints (seen, never explained)

- A sealed hatch on every Trench floor, in the plate and in the Field. Never opens.
- Faint tunnel lines in the cut-away sides of the Field's plinth.
- Station Zero has a stair going down, sealed.
- The colophon and metadata carry "Below: Sealed".
- A low hum from below in each Trench's listening sound.
- One line in the Spine, never explained. Draft: *"The ground is deeper than the cut."*

## Season 2 reveal

1. Studio Residents seed each underground from a starter rule set and the Trench's seed.
2. Holders' agents edit rules through Desk mandates.
3. Underground rounds are scored by properties a script checks: connectivity, solvability, path length, a link to the Trench above.
4. Rule-golf rounds (smallest program that grows a target) join the StrataProof problem book.
5. Neighbouring undergrounds can tunnel into each other.

## Open for Mr G

- Merge the `Below: Sealed` trait into the launch contracts, or leave metadata unchanged and keep the hints in the art only?
- Should the hatch be visible on birth images (PNG, fixed forever), or only arrive in a later revision?
