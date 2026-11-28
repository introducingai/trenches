# Dealt-scene and editing-choice audit

Each panel contains 3,072 fresh four-resident rooms. Each of the 24 material combinations appears in 512 rooms per panel. The predictor learned on a separate 1,536-room training panel. The balanced panel crosses the six briefs with every role/family assignment. The live panel fixes the Billposter at #3 and samples the other three seats as the service does. Every result below uses resident ballots and splits joint wins among the tied prints.

| Held-out panel | Press | Scene rates inside 15–35% | Scene-only predictor | Pooled families inside 22–28% | Tied rooms |
| --- | --- | ---: | ---: | ---: | ---: |
| Balanced | v3 | 6/24 | 68.88% | 4/4 | 315 |
| Balanced | v4 | 24/24 | 27.03% | 4/4 | 402 |
| Live | v3 | 5/24 | 67.73% | 4/4 | 349 |
| Live | v4 | 24/24 | 26.74% | 1/4 | 444 |

The pre-decision predictor selects the dealt scene with the highest training win rate for the observed brief. A uniform prediction earns 25% split-win credit. A separate hit-any-joint measure and its matched chance reference appear in the raw reports. Opening-draft and input hashes match across press versions in both panels.

## All dealt scenes

The left column identifies the unchanged setup on the original playbill. Values are fractional wins per appearance.

| Brief and opening line | v3 balanced | v4 balanced | v3 live | v4 live |
| --- | ---: | ---: | ---: | ---: |
| brief1/scene1 · I HEARD IT LIVE | 33.15% | 22.02% | 27.73% | 25.05% |
| brief1/scene2 · FORECAST: MOON | 0.73% | 25.34% | 0.68% | 24.46% |
| brief1/scene3 · KEEP THIS QUIET | 58.54% | 27.88% | 61.04% | 24.66% |
| brief1/scene4 · DEAD CAT BOUNCE? | 7.57% | 24.76% | 10.55% | 25.83% |
| brief2/scene1 · TABLE FOR TWO | 1.17% | 20.46% | 0.59% | 19.48% |
| brief2/scene2 · SAVE MY SPOT | 2.05% | 29.64% | 2.15% | 30.32% |
| brief2/scene3 · LOST AND FOUND | 75.88% | 27.39% | 72.07% | 27.59% |
| brief2/scene4 · ONE SEAT LEFT | 20.90% | 22.51% | 25.20% | 22.61% |
| brief3/scene1 · SORRY ABOUT THE PING | 29.59% | 24.51% | 28.42% | 21.34% |
| brief3/scene2 · QUORUM REACHED | 0.20% | 25.29% | 0.20% | 25.83% |
| brief3/scene3 · CAN YOU HEAR US? | 70.12% | 28.61% | 70.80% | 27.88% |
| brief3/scene4 · APOLOGY QUEUED | 0.10% | 21.58% | 0.59% | 24.95% |
| brief4/scene1 · SHIPPED A SPEED FIX | 75.98% | 29.59% | 73.34% | 26.46% |
| brief4/scene2 · NO MORE LEAKS | 17.68% | 21.78% | 21.19% | 25.59% |
| brief4/scene3 · BRIDGE RESTORED | 6.35% | 25.00% | 5.47% | 22.27% |
| brief4/scene4 · MOON PATCH 2.0 | 0.00% | 23.63% | 0.00% | 25.68% |
| brief5/scene1 · GREEN CLOSE | 5.86% | 28.03% | 5.47% | 24.17% |
| brief5/scene2 · TRUST THE DOCS | 31.45% | 25.78% | 33.40% | 30.42% |
| brief5/scene3 · ZERO FEES | 11.23% | 26.27% | 12.89% | 22.61% |
| brief5/scene4 · SMOOTH UNLOCK | 51.46% | 19.92% | 48.24% | 22.80% |
| brief6/scene1 · FREE FLOOR RUG | 81.30% | 23.14% | 80.91% | 23.73% |
| brief6/scene2 · FREE DROP | 0.24% | 27.05% | 0.44% | 25.39% |
| brief6/scene3 · ONE CAREFUL OWNER | 15.58% | 28.12% | 14.60% | 25.68% |
| brief6/scene4 · GENUINE OG TOKEN | 2.88% | 21.68% | 4.05% | 25.20% |

## Family and fixed-host exposures

Values show fractional wins, appearances and win rate. In the live panel #3 is always the returned-enclosure Billposter. The raw results include all 16 role/family cells and their room-clustered intervals.

| Cell | v3 balanced | v4 balanced | v3 live | v4 live |
| --- | ---: | ---: | ---: | ---: |
| traverse | 773 / 3,072 (25.16%) | 791.5 / 3,072 (25.77%) | 585.75 / 2,343 (25.00%) | 578.75 / 2,343 (24.70%) |
| court | 703 / 3,072 (22.88%) | 742 / 3,072 (24.15%) | 572.5 / 2,252 (25.42%) | 495 / 2,252 (21.98%) |
| return | 763.25 / 3,072 (24.85%) | 835.75 / 3,072 (27.21%) | 1,277.25 / 5,326 (23.98%) | 1,502.75 / 5,326 (28.22%) |
| comb | 832.75 / 3,072 (27.11%) | 702.75 / 3,072 (22.88%) | 636.5 / 2,367 (26.89%) | 495.5 / 2,367 (20.93%) |
| captionist/comb | 235.75 / 768 (30.70%) | 184.75 / 768 (24.06%) | 233 / 747 (31.19%) | 146.75 / 747 (19.65%) |
| captionist/return | 164.75 / 768 (21.45%) | 235.5 / 768 (30.66%) | 165.5 / 803 (20.61%) | 240.25 / 803 (29.92%) |
| host3 | 0 / 1 (0.00%) | 0 / 1 (0.00%) | 731.75 / 3,072 (23.82%) | 895.5 / 3,072 (29.15%) |

## What the selected edit changes

One contestant changes its final print in a four-person room. Its draft, opponents and the other finals stay fixed. Each panel supplies 12,288 such contestant trials. For “Other offered edit”, average that contestant’s legal alternatives with equal weight. Own credit is one for a sole win and the appropriate fraction for a joint win. The paired difference is actual minus counterfactual, in percentage points, with a room-clustered 95% interval.

| Panel | Substitute | Actual own credit | Substitute credit | Paired difference | Different winners | Any peer changed ranking |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Balanced | Other offered edit | 25.00% | 30.39% | -5.39 [-6.02, -4.75] | 56.90% | 94.45% |
| Balanced | Original draft | 25.00% | 28.51% | -3.51 [-4.46, -2.56] | 41.37% | 77.90% |
| Live | Other offered edit | 25.00% | 30.59% | -5.59 [-6.21, -4.96] | 57.29% | 94.21% |
| Live | Original draft | 25.00% | 25.37% | -0.37 [-1.28, +0.54] | 40.98% | 77.17% |

Both panels contain 24,576 actual-versus-alternative comparisons and 12,288 actual-versus-draft comparisons each. The table gives equal weight to each contestant. The source data also give the fractions of substitutions that helped, hurt or tied each resident, the fraction of the three peer ballots that changed, and all four maker-level breakdowns. A change of winner is evidence that the choice mattered to the simulated jury. A negative paired difference means the substitute earned more credit on average.

## Information available after editing

These predictors use information visible after the resident has chosen. “Selected method” combines the dealt scene with the role-specific intervention. “Final wording” uses the ordered printed caption strings within the brief. A four-appearance prior smooths each training cell toward its original scene rate.

| Panel | Scene alone | Selected method | Final wording | Unseen selected methods | Unseen wording |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanced | 27.03% | 43.77% | 41.47% | 0.00% | 0.00% |
| Live | 26.74% | 44.40% | 41.70% | 0.00% | 0.00% |

## Prespecified point-estimate misses

- **Balanced**. Scenes outside the band — none. Families outside the band — none. Scene predictor 27.03%, within 35%.
- **Live**. Scenes outside the band — none. Families outside the band — court 21.98%, return 28.22%, comb 20.93%. Scene predictor 26.74%, within 35%.

The thresholds concern this synthetic jury and these two sampling designs. Individual scene intervals have no multiple-comparisons adjustment. Human judgments of joke quality, maker agency and geographic recognition require a separate reader study.

[Protocol](scene-agency-protocol.md) · [Audit program](scene-agency-audit.mjs) · [v3 training](scene-agency-v3-train.json) · [v3 holdout](scene-agency-v3-holdout.json) · [v4 training](scene-agency-v4-train.json) · [v4 holdout](scene-agency-v4-holdout.json)
