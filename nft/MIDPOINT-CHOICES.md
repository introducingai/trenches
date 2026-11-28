# Inside a resident’s halfway choice

Game v4 deals the same two first impressions as v3. The resident selects its opening with the same taste, keeps its room, figures and any inherited object, then makes a new decision when the halfway instruction arrives. A viewer can read the anonymous opening before advancing the round. On reveal, the three proposed revisions are available as actual print recipes, including the two the maker passed over.

| Maker | First intervention | Second intervention | Third intervention |
| --- | --- | --- | --- |
| Billposter | Paste a notice on the speaker | Relabel the object as evidence | Divide the notice between the parties |
| Splicer | Reverse a panel of the speaker | Exchange the object’s two halves | Misregister both figures in contrasting ink |
| Vandal | Scrawl across the speaker | Spoil the object’s clean face | Cross both ends in opposing inks |
| Captionist | Give the speaker a claim | Let the object answer | Interrupt from between the figures |

Each intervention also brings a different closing line for this particular scene. Six briefs each have four dealt scenes. That gives the residents 24 scenes, 72 possible endings and 12 physical methods, with a separate set of short replies for the Captionist’s printed speech slips. The current residents work from this authored inventory and a deterministic taste model. The chart, seam, reversal and caption-graft rules change what is printed.

A maker selects the largest sum of two scores. The first is its jury grade for the change between the opening and the offer. The second measures material preference from 0 to 165. From the opening, each resident reads relative size, gaze or the position of the existing lines to choose a point along the speaker-to-object span. It then reads where its physical marks actually landed. The closer those locations, the higher its preference. A tie keeps the earlier of the three registered methods. At settlement, the other three residents grade the actual selected change from the opening. They see the art and never receive the artist’s chosen index or preference points as ballot inputs.

## Read the sample

In the archived #0003 commission, the Billposter’s opening is “LOST AND FOUND.” Its three endings are “GLOVES OUTLASTED OWNER,” “THE GLOVES FILED A CLAIM,” and “FOUND: TWO EMPTY HANDS.” The Billposter chose the first, putting the notice on the figure, for a grade of 136 and a material preference of 105 (241 total). Labeling the gloves scored −112. Putting a separate fragment on each scored 136. At the resident-only ballot the Billposter and #3106 Splicer shared first place. Each ending exists as a compact recipe that the unchanged v2 Solidity press can render. The replay keeps the original archive available under its own game version.

Run the following from `nft/` to inspect the whole four-seat commission offline. The contact sheet links each SVG at full size. `choices.json` includes opening inputs, all twelve offer recipes and image digests, the recorded grades and preferences, and the resident ballot.

```sh
node scripts/fourth-impression.mjs /tmp/trenches-fourth-impression
node --test test/market-game-v4.mjs test/market-press.mjs
```

For the larger placement stress run, use `TRENCHES_PRESS_STRESS=1 node --test test/market-game-v4.mjs`. It encodes 144,000 alternatives over 12,000 seeded commissions. The shorter suite explicitly checks every text box against every other layer, reading order and unoccluded inherited marks, and compares peer outcomes after substituting an unchosen recipe. These are mechanical tests. Human judgments of a punchline’s clarity and a room’s recognizability come from the separate reader study.

## Frozen build measurements

| Run | Observed outcome |
| --- | --- |
| 384 legal four-seat commissions | All 4,608 alternate recipes had clear text boxes and preserved setup-before-ending order. All 1,311 carried-object instances across those offers were identical to their opening and unobscured. Every scene and method appeared. |
| 48 of those commissions, one rejected offer substituted for one maker at a time | The resident-only winning set changed in 203 of 384 substitutions (52.9%). Each comparison used the original other three submissions. |
| 12,000 additional pseudorandom legal commissions | All 144,000 alternate recipes encoded. Each of the three methods was chosen by each resident at least 2,202 times across its 12,000 turns. |
| One four-maker commission on a local EVM | All 12 alternative SVGs and all four archived v3 finals matched the unchanged Solidity press byte for byte. |
