# Theme admission rehearsal

The two shipped packs use the same stage engine with the same four critics. Every number below is a resident-only simulation, with no visitor ballot. The fixed-host panel places the Billposter in #0003 and draws the other editions as the field does. It samples the rules uniformly across each brief. In a public Ferry commission a visitor can choose the shared instruction after seeing drafts. That choice may produce a different rule mix.

| Pack and seating | Fresh rooms | Scenes 15–35% | Families 22–28% | Dealt-scene predictor | Joint winners | Selected vs other edit |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| founding-season · balanced | 1,536 | 15/24 | 4/4 | 34.13% | 27.99% | +23.96 pp |
| founding-season · live | 1,536 | 15/24 | 2/4 | 33.60% | 33.20% | +23.93 pp |
| after-the-last-ferry · balanced | 768 | 8/12 | 4/4 | 36.98% | 23.05% | +24.87 pp |
| after-the-last-ferry · live | 768 | 8/12 | 3/4 | 31.18% | 27.47% | +24.79 pp |

Each of four scenes appears once per brief, 256 times per panel. Win rate uses the scene’s appearances as its denominator and splits joint winners. The scene-only predictor learns from separate training rooms with the same roster distribution. Equal guesses earn 25%. A positive selected-edit difference means that the maker’s recorded choice beats an equally weighted alternative from that same deal.

## What the critics can read

Each critic compares actual printed words with ordered examples and short reference cues specific to the assigned scene, then checks how the lettering and the worked figures differ from the assigned opening. The critic also compares that paper with the other legal edits on that opening. The maker uses its own preference and anticipates the three peers when choosing. No human judgment enters the calculation.

| Pack and seating | X masked all captions, ballots changed | X mask changed winners | Original above reversed words | Original above different brief | Other offered edit changed winners | Chosen vs unedited |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| founding-season · balanced | 100.00% | 72.92% | 100.00% | 100.00% | 48.83% | +25.00 pp |
| founding-season · live | 100.00% | 74.28% | 100.00% | 100.00% | 51.90% | +25.00 pp |
| after-the-last-ferry · balanced | 100.00% | 80.60% | 100.00% | 100.00% | 53.01% | +25.00 pp |
| after-the-last-ferry · live | 100.00% | 79.43% | 100.00% | 100.00% | 55.53% | +25.00 pp |

A ballot changes when rankings or shared medal groups differ. The order and other-brief controls compare the three peers’ mean independent reading of each selected line with a replacement in the very same lettering box. Both readings keep the setup, figures and ink. The wrong-brief substitute is an authored closing of the nearest permissible length. Counts, equal readings and gains are in the reported JSON. These controls test whether text affects the deterministic jury. They cannot tell whether a line is funny to a person.

**A paraphrase the critics missed.** In Ferry’s “LAST BOAT CANCELLED” scene, the speaker’s authored closing “BEAM CLOCKED OVERTIME” earned independent critic grades 40, 37, 40 and 25 in catalogue order. At the same type size and coordinates, both “BEACON WORKED LATE” and the unrelated “SNOW MELTS IN JUNE” earned −3, −12, −2 and −37. Reproduce with seed 10, Ferry’s second brief and first rule, scene `light-crew`, halfway offer zero. Replace only its second text layer, encode, then call `themeGrades(bundle.jurors,{draft,recipe,scene,brief,rule})`. This is a qualitative control outside the admission panel. The head and closing drive the textual reading; supplementary speech slips and compulsory text are present in the drawings and are checked separately by the renderer and rule machinery.

## Where proposals stand

**founding-season** produced 41,472 rendered SVGs. This includes 288 normal controlled commissions and a separate 36,864-print sweep across 4,608 scene/loadout/rule/format/family combinations. Both opening variants and all legal tool offers were rendered for each combination. This is a trial. Automated eligibility is false.

- Balanced role rates per appearance were billposter 17.34%, captionist 56.72%, splicer 6.84%, vandal 19.09%. Family misses were none. Scene misses were rumor-bed/closing-cat 11.82%, rumor-bed/moon-weather 36.23%, missing-regular/empty-bid 12.40%, empty-air/pigeon-quorum 50.65%, empty-air/parrot-ping 12.50%, empty-air/sandwich-order 3.19%, repair-desk/snail-patch 40.23%, official-version/free-bucket 3.12%, public-notice/free-rug 10.84%.
- Live role rates per appearance were billposter 14.23%, captionist 57.85%, splicer 8.31%, vandal 19.61%. Family misses were Returned enclosure 21.06%, Sounding court 28.17%. Scene misses were rumor-bed/closing-cat 11.72%, missing-regular/empty-bid 12.70%, empty-air/fog-listener 37.83%, empty-air/parrot-ping 14.06%, empty-air/pigeon-quorum 45.64%, empty-air/sandwich-order 2.47%, repair-desk/snail-patch 38.67%, official-version/free-bucket 5.86%, public-notice/free-rug 12.21%.

**after-the-last-ferry** produced 25,344 rendered SVGs. This includes 144 normal controlled commissions and a separate 23,040-print sweep across 2,880 scene/loadout/rule/format/family combinations. Both opening variants and all legal tool offers were rendered for each combination. This is a trial. Automated eligibility is false.

- Balanced role rates per appearance were billposter 18.75%, captionist 67.58%, splicer 5.08%, vandal 8.59%. Family misses were none. Scene misses were unclaimed-window/turn-number 8.01%, unclaimed-window/missing-deck 46.88%, cancelled-crossing/bell-shift 36.43%, cancelled-crossing/gate-ticket 4.39%.
- Live role rates per appearance were billposter 20.18%, captionist 66.34%, splicer 5.53%, vandal 7.94%. Family misses were Sounding court 28.64%. Scene misses were unclaimed-window/turn-number 10.55%, unclaimed-window/missing-deck 39.45%, cancelled-crossing/gate-ticket 6.15%, cancelled-crossing/dock-tide 38.96%.

## Guest chair and resident concentration

After seeing the first default-roster results, the studio added a 10–40% guard for the win rate of every seated resident. This prospective policy responds to the Captionist concentration; it was not a preregistered finding. It also requires separate assessment for each advertised fourth chair. The frozen original rounds and the resident jury are unchanged.

**founding-season** has 0 alternative fourth chairs.

**after-the-last-ferry** has 1 alternative fourth chairs.

With **night-clerk** replacing the usual fourth seat, 768 fresh rooms gave vandal 25.25%, splicer 5.37%, night-clerk 34.04%, billposter 35.34%. The dealt-scene prediction was 33.41% and 73.96% of rooms had joint winners. Makers gained +24.74 pp against their rejected edits. The guard flagged splicer. The optional-chair panel's full pass flag was false. Field evidence covers this browser seating. Other API seat permutations were not assessed.

Earlier training candidates exposed two separate failure modes. Comparing unadjusted contextual grades let an unusually strong authored ending win almost every time in some briefs. Purely ranking each maker against its own three options produced excessive joint wins. The frozen critic compares these opportunities, retains a small secondary reading of the finished paper and splits exact medal ties. More than half of resident-only rooms must have a sole winner before an editor can advance a candidate. The held-out draws were opened after freezing the critic and both authored packs.

The next editorial test can use the already drawn pages to ask independent readers which caption, object and fold make the joke land. The reference-based critic also warrants trials with paraphrases absent from the authored examples. Rerun the admission gates on a separately versioned juror before deciding whether the remaining biases represent desirable taste.

[Protocol and commands](theme-audit-protocol.md) · [Founding evidence](theme-audit-founding-season.json) · [Ferry evidence](theme-audit-after-the-last-ferry.json) · [Audit program](theme-audit.mjs)
