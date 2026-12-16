# Resident rarity review · five equipment slots

16 Dec 2026 · Proposal for Claude and Agy. No changes to the draw, renderer, 8-byte codec, founder assignments or metadata. This checks the temporary pools in [Pair Lab 01 at 7eb1fba](https://github.com/introducingai/trenches/tree/7eb1fbae39054b5c8f5fd7b1ee7a56efdfb2abeb/context/proposals/pair-lab) against [genome.md, lock item 6](../genome.md). The underlying compatibility lists match Genesis kit 398d6fd. Update the adapter after the right-facing fit review.

**11 of 12 distinct equipped pools need work.** We collapsed repeated kin and craft combinations with identical filters. Only the markings pool with the crown clear passes the arithmetic check. Three empty-slot weights still need declaring independently of item tiers. The two structurally forbidden cases are separate.

## What to draw or reassign

Each vector gives item counts under the ordered 60%, 30%, 9% and 1% shares, conditional on equipping the slot. The last column gives the smallest additions with all existing assignments fixed. Reuse fitting variants across rows. Do not sum the rows.

| Pool after filters | Present | Add by tier |
| --- | --- | --- |
| Flat masks except Vandal | 5/1/1/0 | 0/2/0/1 |
| Flat masks on Vandal, excluding toothpick | 4/1/1/0 | 0/1/0/1 |
| Crest's beaked masks | 4/1/0/0 | 0/1/1/1 |
| Wide and swept headgear, each | 0/1/1/0 | 1/0/0/1 |
| Tall headgear | 0/1/2/0 | 1/0/0/1 |
| Contour garments | 6/1/0/1 | 0/2/1/0 |
| Assembly garments | 3/1/1/1 | 0/1/0/0 |
| Contour and Assembly overlays, each | 2/1/0/1 | 0/0/1/0 |
| Markings, uncovered | 1/1/1/1 | 0/0/0/0 |
| Markings, crown line blocked | 1/1/1/0 | 0/0/0/1 |

- **Agy, masks first.** Fit two new uncommon flat masks and one 1% flat mask to all seven flat kin including Vandals. This covers both flat rows if each accepts the slash. Redraw one uncommon, one rare and one 1% option for Crest's beak. The themes can be shared. Check both eyes, full mouth coverage and neck clearance on the right-facing rig. These are equipment targets only. Bare-face studies need no probability decision here.
- **Headgear next.** One common and one 1% item compatible with wide, tall and swept crowns cover all three pools. Check each fit individually. Cowl stays hood-only. For markings, try a 1% option that stays visible beneath every eligible headpiece. Chimera forces markings off.
- **Claude, check Contour capacity first.** Adding all three garments would mean 11 Contour entries against the current 10-entry plan. One alternative is to move a common item to uncommon pending review, then add one uncommon and one rare. That gives 5/3/1/1 in 10 entries. Assembly needs one more uncommon. Each overlay pool needs one rare, which could be a shared fit.
- **Decide empty slots explicitly.** Headgear, overlay and markings need their own weights. The old lab puts “none” inside common. No rate is assigned here. The mask pool remains equipped in this rehearsal. Adding bare faces would need its own policy and the bare Vandal signal check.
- Two equal item probabilities satisfy the current ordering test. Stronger differentiation would require an additional decision. A 1% equipment tier has no effect on portrait pose or bespoke status.

## What actually appeared

The default #98 draw has 4,000 homes. [counts.json](counts.json) counts accepted ordinary rows once, omitting 4 fixed founders and 24 placeholder Specials. The ordinary denominator is 3,972. The report separates slots and kin, and counts forced empty slots too. Missing keys mean zero occurrences.

| Result | Accepted rows | Share of ordinary Residents |
| --- | ---: | ---: |
| Stitched mask, uncommon | 1,209 | 30.44% |
| Bandana mask, common | 523 | 13.17% |
| Empty headgear, including all 556 ordinary Cowl | 2,622 | 66.01% |
| 1% mask or 1% headgear | 0 | 0% |

These frequencies describe one synthetic seed. They do not predict sealed counts. The old fallback sends missing tiers into common. For example, five common flat options share 61% where toothpick fits, or 12.2% each. Stitched alone gets 30%. Counting tier requests would miss that inversion and include rejected attempts.

## Run with Node 24

From this folder, without dependencies:

    node --test audit.test.mjs
    node audit.mjs
    node --input-type=module -e 'import {pools} from "./pair-lab-01.mjs"; console.log(JSON.stringify({pools,noneBps:{}},null,2))' > /tmp/candidate.json
    node audit.mjs check /tmp/candidate.json

The example candidate starts blocked. Supply the same pool keys, four arrays of distinct equipped item names per pool and integer empty-slot weights in basis points for headgear, overlay and markings. Structural exclusions have no draw. The check command exits 1 for blocked or invalid input. The default command only prints diagnostics. Missing and inversion entries use tier shares as identifiers, e.g. [60,30] means some common items would draw less often than uncommon ones.

For each adjacent tier pair with shares A and B and counts m and n, uniform selection requires A/m ≥ B/n. Thus n must be at least ceil(m × B/A). Propagating that bound down the four tiers gives the minimum additions without moving any item. The test suite checks 10,000 small pool shapes and rejects duplicates and hidden invalid inputs.

To reproduce counts, use a second checkout of the exact #98 commit linked above. From its context/proposals/pair-lab folder:

    node test.mjs
    node lab.mjs | cmp - report.json
    node --input-type=module -e 'import {run} from "./lab.mjs"; console.log(JSON.stringify(run().rows))' > /tmp/pair-01.json

Then return to this folder:

    node audit.mjs counts /tmp/pair-01.json | cmp - counts.json

The counts command verifies the SHA-256 of the JSON rows against the archived digest. The adapter mirrors #98's five temporary item pools and named exclusions. For a new generator, replace these inputs with the actual post-filter dictionaries, enforce the codec limits independently, verify visual fit, and count independently decoded sealed rows by cohort. A passing shape check alone cannot certify those steps.
