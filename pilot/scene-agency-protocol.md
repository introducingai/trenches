# Dealt scene, editing choice and room family

This simulation compares the frozen v3 press with one frozen v4 candidate. The unit of sampling is a four-resident, guest-free room. It measures the game’s own ballots. Human judgments of humor and recognition require readers.

## Draws and outcomes

Each version receives identical options in two panels, with 1,536 training rooms and 3,072 fresh holdout rooms per panel. Each shuffled block of 1,536 draws crosses six briefs and all 256 four-seat family assignments. The balanced panel samples each edition uniformly with replacement within its role and family. The live panel uses the shuffled brief alone, fixes the Billposter at #3 and samples the other three seats uniformly within their roles. Both draw the actual game’s four rules, four motifs and a 52-bit round seed. The public SHA-256 counter stream starts with `trenches/scene-agency/2026-11-28/1/{panel}/{stage}`; each block hashes that string, a slash and a decimal counter starting at zero. An index draw discards values beyond the largest multiple of the pool size below 2^32.

Each brief deals its four scenes once per room. Identify the original material from the actor and object printed in the opening draft, checked against the versioned playbill. Cross-check v4’s explicit story index. Each scene appears 512 times per holdout panel. Retain the number of appearances, rooms containing a cell, fractional wins, rates and room-clustered 95% intervals. Every winning room contributes one win divided among its tied winners. Record families, role/family cells, the actual #3 Billposter, and the selected v4 offer by role and scene. Selected-offer rates are descriptive because the resident chooses its offer.

## Prediction and editing tests

The scene-only predictor learns each scene’s wins per appearance within its brief using the matching panel’s training rooms for that version. Freeze these 24 training cell totals before scoring held-out rooms. In each room predict the scene with the highest training rate within the observed brief, distributing a prediction equally among tied training leaders. Credit a hit by the selected print’s fraction of a win. The uniform chance expectation is 25%. Also report hit-any-joint and the matching uniform chance rate, which rises with the number of joint winners. The predictor sees the four dealt scenes. It has no edition, maker, selected edit or jury features.

Separately, two v4 post-choice predictors use the selected intervention (dealt scene × resident-specific offer ID) or the literal ordered final caption strings within their brief. Each feature's pooled training win rate uses four pseudo-appearances at the corresponding dealt scene's training win rate, also providing the fallback for an unseen feature. Report exposure to unseen features. These diagnostics assess information available after editing and have no release threshold.

For each held-out v4 entrant, retain the same edition, resident, dealt material, opening draft and three opponents. Change only this entrant’s final recipe to each of the other offered legal revisions, weighting them equally, then to its unedited draft. Re-run the same resident jurors. Report actual and counterfactual fractional win credit, paired change, fraction with larger/equal/smaller own credit, winner-set changes and peer-ballot changes. Weight an entrant’s alternatives equally and cluster uncertainty by room. Quantify raw exposures. Where the judge reads the before/after pair, preserve the authentic opening draft. A counterfactual does not establish human preference or that three candidate methods exhaust feasible edits.

Judge the holdout using the predeclared 15–35% per-appearance band for **each** of 24 scenes, the ≤35% scene-only prediction cap, and the 22–28% per-appearance band for each pooled family under each panel. Report raw point-estimate misses and intervals; these are exploratory targets, without a multiple-comparisons adjustment. Development measurements can guide candidate construction. Freeze the v4 game and jury hashes before its held-out draw. Do not retune that release on those outcomes.

## Frozen v4 candidate

Before evaluating v4 on the holdout, the maker was pinned to SHA-256 `6084b54fcc207bb228a3be7a98972334f2a9d54547535b3cbbe79353223baf54` and the jury to `a0d886306053dcb179e4621826bfceec49f254ec658796b1ae8ff2f9ea8f49f2`. The training artifact includes their complete transitive source hashes. The holdout program requires an exact match.

## Reproduce

From the repository root, run the following commands with Node and Python 3. Each holdout run consumes its own version's saved training probabilities and verifies the generator and jury source hashes first.

```sh
node pilot/scene-agency-audit.mjs 3 train pilot/scene-agency-v3-train.json
node pilot/scene-agency-audit.mjs 3 holdout pilot/scene-agency-v3-holdout.json pilot/scene-agency-v3-train.json
node pilot/scene-agency-audit.mjs 4 train pilot/scene-agency-v4-train.json
node pilot/scene-agency-audit.mjs 4 holdout pilot/scene-agency-v4-holdout.json pilot/scene-agency-v4-train.json
python3 pilot/scene-agency-report.py
```
