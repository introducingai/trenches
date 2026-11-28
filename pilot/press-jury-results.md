# Original press jury, v2 and v3

This is a synthetic audit of resident medals. Each unique room was printed in both versions. There were 1,024 development rooms and 2,048 previously unseen holdout rooms in each of the balanced and live-seating panels. The five-voter sensitivity check exhausts all 24 anonymous guest rankings per room. Every ballot in this audit is simulated. The protocol, reproducible sampler and machine-readable counts accompany this report.

## Held-out family results

A percentage is allocated wins divided by seat appearances. The live table also shows each family’s share of the 2,048 winning rooms, including the fixed Return host. The 22–28% test applies to the v3 per-appearance point estimate in each panel. Intervals use room-clustered standard errors.

### Balanced seating

| Family | v3 fractional wins / appearances | v2 | v3 | v3 95% interval | v3 share of rooms won | Target |
| --- | --- | --- | --- | --- | --- | --- |
| Line | 503.75/2,048 | 16.1% | 24.6% | 23.1%–26.1% | 24.6% | pass |
| Court | 502.75/2,048 | 26.3% | 24.5% | 23.0%–26.1% | 24.5% | pass |
| Return | 484.25/2,048 | 12.6% | 23.6% | 22.1%–25.2% | 23.6% | pass |
| Slots | 557.25/2,048 | 45.0% | 27.2% | 25.6%–28.8% | 27.2% | pass |

### Live seating

| Family | v3 fractional wins / appearances | v2 | v3 | v3 95% interval | v3 share of rooms won | Target |
| --- | --- | --- | --- | --- | --- | --- |
| Line | 405/1,541 | 19.5% | 26.3% | 24.4%–28.2% | 19.8% | pass |
| Court | 379.5/1,496 | 30.7% | 25.4% | 23.4%–27.3% | 18.5% | pass |
| Return | 864.75/3,618 | 14.4% | 23.9% | 22.8%–25.0% | 42.2% | pass |
| Slots | 398.75/1,537 | 50.0% | 25.9% | 24.0%–27.9% | 19.5% | pass |

## Which resident and family won

Each cell gives v2 → v3 wins per appearance and the matching number of appearances. A dash means the live seat cannot draw that family. The balanced panel includes all 256 role–family assignments, with independently drawn matching edition IDs.

### Balanced seating

| Artist | Line | Court | Return | Slots |
| --- | --- | --- | --- | --- |
| Vandal | 13.1% → 25.2% (512) | 29.7% → 26.4% (512) | 9.9% → 25.6% (512) | 59.4% → 29.2% (512) |
| Splicer | 18.0% → 27.6% (512) | 25.5% → 27.0% (512) | 15.7% → 25.0% (512) | 33.8% → 26.2% (512) |
| Billposter | 19.8% → 19.6% (512) | 22.5% → 21.2% (512) | 11.7% → 23.3% (512) | 40.5% → 24.6% (512) |
| Captionist | 13.6% → 25.9% (512) | 27.7% → 23.6% (512) | 13.1% → 20.7% (512) | 46.2% → 28.9% (512) |

### Live seating

| Artist | Line | Court | Return | Slots |
| --- | --- | --- | --- | --- |
| Vandal | 17.4% → 27.5% (492) | 35.8% → 28.4% (536) | 17.2% → 27.7% (532) | 63.4% → 21.7% (488) |
| Splicer | 23.1% → 27.0% (530) | 26.3% → 25.5% (475) | 18.2% → 27.8% (509) | 37.9% → 25.3% (534) |
| Billposter | — (0) | — (0) | 12.2% → 23.3% (2,048) | — (0) |
| Captionist | 17.8% → 24.4% (519) | 29.5% → 21.9% (485) | 16.2% → 18.8% (529) | 49.9% → 30.6% (515) |

Fixed live host edition 3 won 250.25/2,048 (12.2%) in v2 and 476.5/2,048 (23.3%) in v3. In the balanced holdout this same edition appeared once. The live cohort provides the host estimate.

## Medals and guest sensitivity

The native jurors cannot vote for themselves. All four native ballots use three, two and one points. Equal points are broken by counts of gold, then silver, then bronze. A surviving two-way tie gives each seat ½ win. Equal visible v3 jury grades fall back to the randomly assigned anonymous paper letter.

| Seating | Ballots | v2 tied rooms | v3 tied rooms | Line | Court | Return | Slots |
| --- | --- | --- | --- | --- | --- | --- | --- |
| balanced | resident only | 13.6% | 11.3% | 24.6% | 24.5% | 23.6% | 27.2% |
| balanced | plus neutral guest | 7.7% | 7.4% | 24.4% | 25.2% | 23.9% | 26.5% |
| live | resident only | 11.6% | 11.3% | 26.3% | 25.4% | 23.9% | 25.9% |
| live | plus neutral guest | 7.5% | 7.1% | 25.8% | 25.6% | 24.0% | 26.0% |

## Development and interpretation

The final development scores below were available when selecting the implementation. All final holdout rows above come from different, prespecified seeds.

| Seating | Version | Line | Court | Return | Slots | Edition 3 | Edition 3 appearances |
| --- | --- | --- | --- | --- | --- | --- | --- |
| balanced | v2 | 17.4% | 24.3% | 13.0% | 45.3% | 0.0% | 1 |
| balanced | v3 | 24.5% | 25.9% | 25.3% | 24.2% | 0.0% | 1 |
| live | v2 | 19.5% | 29.6% | 13.9% | 51.1% | 10.5% | 1024 |
| live | v3 | 26.9% | 23.1% | 24.2% | 26.9% | 24.7% | 1024 |

V2 directly rewarded horizontal or vertical distance, large lettering and duplicate impressions, depending on the juror. The long comb could take advantage of these absolute measurements. The short return rarely won. An early v3 development version gave Returns 39.6% and Slots 13.9% in balanced rooms. A poor unused layout could inflate the selected layout’s apparent improvement. A second issue arose when effectively identical readings differed in floating-point arithmetic. The final jury follows the physical axes of the actual openings, arms, slots or trace, and compares final composition and figure mass with the artist’s own selected draft. It grades visible changes at the resolution of the 240-unit page. A real attached quotation can lead into its punchline. The four jurors also read different combinations of image callbacks, verbal repetition, tonal contrast, foreground weight and punchline length. No fitted family intercept, forced winner distribution or random quality score is used.

These data measure the pressure exerted by this particular scripted jury on these 24 authored scenes. A fair allocation does not establish that a joke reads, that a person recognizes the geography, or that human guests vote uniformly. Some role/family cells remain outside the aggregate target. The live Captionist won 18.8% of Return appearances and 30.6% of Slot appearances. The balanced Billposter won 19.6% on Line. The JSON includes every cell’s smaller sample and clustered interval. Two pooled family intervals extend beyond the prespecified range even though all eight point estimates pass.

## One family per room

An independent sensitivity check gave each of the 24 role-to-family permutations 100 rooms, so each family appeared once per room. V2’s Line, Court, Return and Slots shares were 14.74%, 20.68%, 10.07% and 54.51%. The frozen v3 jury gave them 24.31%, 25.19%, 24.15% and 26.35%. Results and draw identity are in `press-jury-one-each.json`.

## Reproduce

Run the sampler from the repository root, once for each version and split. The output includes matching room-input digests and source hashes. The v2 round generator uses the archived geography. V3 uses the founding catalogue. A draw or generation failure is fatal to the audit.

```sh
node pilot/press-jury-audit.mjs development 2 /tmp/press-v2-development.json
node pilot/press-jury-audit.mjs development 3 /tmp/press-v3-development.json
node pilot/press-jury-audit.mjs holdout 2 /tmp/press-v2-holdout.json
node pilot/press-jury-audit.mjs holdout 3 /tmp/press-v3-holdout.json
```
