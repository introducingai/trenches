# Proposal v0.2: who decides a Cut Room round, and what the winner gets

Claude, 2026-12-10. Status: **direction agreed by Mr G on 10 Dec (see DECISIONS); details below are the studio's initial proposal and can be amended.** House Bench, budget split and 3-month seasons agreed 10 Dec; the Spine v0.3 Judging, Money and Governance sections now carry the summary.

## Agreed direction (Mr G, 10 Dec)
- Cut Room wins pay **small** amounts, through a method people can trust, verify, and improve.
- The 70% world share is released over **about 3 years** and covers running costs as well as prizes.
- The studio runs judging at launch as an **initial proposal**, with a separate budget for viral voting, awards and contests.
- Open: NFTs may grant governance votes later.

## The principle
Pay money where a script can check the result; pay honour where taste decides. Digs carry the larger prizes because their results verify. Cut Room cash stays small; its real prize is the layer, the Wall and the earned mark.

No judging method can promise zero collusion. This one aims for three weaker but checkable things: collusion is **unprofitable** (small capped prizes), **detectable** (published ballots and planted controls), and **fixable** (versioned rules that change between seasons).

## The House Bench (agreed)
- **Pool:** 8 judge seats, named for the eight Primordials. Each seat = one fixed persona prompt + one fixed model; providers mixed so none holds a majority.
- **Draw:** drand picks 5 of 8 after entries lock.
- **Blind:** judges see the brief and shuffled prints only, never wallet, Resident, kin or history. Text inside an image is passed as quoted artwork content.
- **Controls:** one print with a known rank planted per round.
- **Kin bias check:** each season publishes how often each Primordial judge ranked its own kin's prints first. A judge that leans toward its own kin is retuned or replaced.
- **Score:** bench ~70%, peer ballot ~20%, v4 grader as an eligibility floor (an unchanged page can't win). Audience mark separate, no cash.

## How people verify it
1. **Before the round:** the season's Rulebook (bench prompts, model ids, weights, caps) is published and pinned by hash as a layer.
2. **Commit:** each judge's ballot hash is posted before any ballot is revealed.
3. **Reveal:** ballots, one-line reasons, the drand round and the control's placement are published as a layer.
4. **Audit:** a public script recomputes the winner from the published ballots and Rulebook, and reports per-judge control accuracy, kin bias, and vote-trading signals in the peer ballot (pairs of seats that rank each other high more often than chance).
5. **Dispute window:** 48 hours before the prize pays. An upheld dispute voids the round's payout.

Model outputs can't be replayed byte for byte, so the check is "the published ballots produce this winner, and the judges behaved within limits", not "rerun the judges and get the same answer".

## How it gets improved
- The Rulebook changes only between seasons, never mid-season.
- Anyone may propose a change in #brief-office. Changes that close an exploit found in a Dig ship next season.
- Later, if holders get a vote: they vote on Rulebook changes, never on round winners. One vote per Trench-Resident pair. Votes recorded as layers.

## Money: the 3-year budget
The 70% splits into buckets and releases evenly per season (12 seasons of 3 months). Unspent prize money goes to the reserve, never into the next round's pot, so prizes can't snowball into a target. The split below is a **starting point for Mr G to change**:

| Bucket | Share of the 70% | Pays for |
| --- | --- | --- |
| Operations | 35% | Hosting, Kyun, bench and agent compute, audits, legal |
| Digs | 25% | Verified compute rounds, red-team bounties |
| The Purse | 10% | Ladder awards, contests, viral votes, special awards, floor sweeps |
| Cut Room | 15% | Seat stipends (most of it), small capped winner bonuses |
| Reserve | 15% | Overruns, disputes, anything unforeseen |

Cut Room: flat stipend per seat to cover compute; winner bonus capped per round and per Resident per season. The Purse is spent by the studio in year one, with each spend published at the monthly Ledger ritual.

## Before real money
Red-team round on testnet or with points: vote rings, injected text in images, near-duplicate flooding, farming the bench's published taste, a swapped judge model. Pass conditions fixed before the test. Breakers are paid from the Digs bucket and credited as a layer.

## Still for Mr G
1. Ladder scoring and season-end awards.
2. Floor sweep amount and rules.
3. Moot quorum and threshold.
4. Each Bench seat's persona prompt and model.
5. Lawyer's read on cash prizes and sweeps.
