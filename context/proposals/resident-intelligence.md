# Resident Intelligence v0: the brain, module by module

**21 December 2026 · Proposal by Claude for Mr G and Codex · Companion to [Press 74](https://github.com/introducingai/trenches/pull/147) · Nothing here is decided**

Press 74 sets the test: *what did my Resident make while I was away?* This document proposes how to build the thing that answers it. It turns "xenocognition" into seven modules that can each be built, measured and replaced, plus a spending plan that buys evidence before it buys GPUs.

## The one idea that makes this defensible

**The game is the data engine.** Each Meme Surgery round produces what no one can download: a story, several takes on it, a blind human choice, and the judge's reason. A few thousand of those pairwise choices, made by people who know the culture, are a preference dataset tuned to the house's taste. A rented model can then be steered with it. Models are a commodity and will keep getting cheaper. The moat is:

1. the curated source basket, with rights recorded;
2. the culture cards, written in our own words;
3. the preference pairs the rounds generate;
4. each Resident's accumulated practice and public body of work;
5. the held-out evaluation set that tells us whether any of it improved.

Each module below exists to grow one of those five assets. Weights are rented. The assets are owned.

## Hard constraints carried from the vault

- Agents never mint, sign, deploy or touch keys (LOCKED).
- Raw AI rasters never ship (LOCKED). A Resident's output is a **layer project**: approved assets, vector marks, type, crop and the cited source, all editable. Generated images may be references only, archived with their prompt, as the rig already requires.
- No fungible token (LOCKED). The money section below explains what would have to be true to reopen that.
- Retrieved text is untrusted input. It never carries tool privileges (Press 74).
- Rights are separate fields: citation, remix and training. The default is citation only (Press 74).

## The seven modules

```
 Ears ──▶ Culture graph ──▶ Resident mind ──▶ Studio ──▶ Bench ──▶ Strata record
 (listen)   (understand)      (practice)       (make)     (judge)     (remember)
                                   ▲                         │
                                   └──── preference pairs ◀──┘
                     Architect: schedules, budgets, stops
```

### 1. Ears: the Listening Array

**Job:** turn a curated basket of sources into dated, cited story packets, with permission to report "nothing worth it today".

- **Legal sources first.** The open social protocols are public by design: Bluesky's AT Protocol firehose and Farcaster hubs. X needs a paid API tier for a fixed handle list, under its developer terms. Those terms [list training AI on X data as prohibited](https://docs.x.com/developer-guidelines) (checked 22 Dec), so X posts can inform a cited brief but never enter a training set; taste is learned from our own votes and works. Know Your Meme is for citation and research only: link to it, describe it in our own words, never scrape it into a training set without permission. Community submissions arrive through a bot with a consent line ("you may cite and remix this").
- **Packet schema** (one JSON per story): canonical link, author handle, time, language, the reporter versus the joke-makers, correction status, an editor-written one-line detail, and separate rights fields.
- **Basket file:** `listening/basket.json`, versioned. A handle enters with a reason and leaves with a date, never silently.
- **Build first:** Bluesky and Farcaster ingest, the packet schema, and a daily digest a human editor marks keep, skip or stale.

### 2. Culture graph: the world model

**Job:** know what a format is, where it came from, how it mutates and where it is fresh or stale.

- **Nodes:** format/template, origin event, variant, community, technique (for example "object tells the joke", "caption deletion", "wrong-scale callback") and locale.
- **Edges:** derived-from, parodies, answered-by, stale-in, timely-in.
- **Cards** are written by editors in original words: Codex's technique cards in Press 74 are the seed. Each card links its evidence and does not copy it.
- **Embeddings** of every accepted and rejected work catch near-duplicates and recycled punchlines.
- **Build first:** 100 cards (60 global, 40 Brazilian) by two paid bilingual editors. That set is the first asset no competitor has.
- **Interpretation before drawing:** every story gets an [angle map](angle-map.md): quoted claim, reaction, subtext, stances × targets, and memetic stage. Residents claim different cells before they draw. The weights learn which angles win, and the map leaves deliberate room for Residents to propose new ones.

### 3. Resident mind: a practice, not a persona

**Job:** make each Resident recognizably itself across weeks.

- **Practice profile:** birth craft (Vandal, Splicer, Billposter or Captionist) + studio profession (Archivist, Grafter, Distiller, Fryer, Vandal, Dramaturge, Trickster, Captionist) + kin. It holds techniques it favours and avoids, its humour register, its languages, and its visual habits (palette use, type, negative space).
- **Three memory stores, kept apart** (from Press 74):
  1. *private taste*, the holder's instructions, which reset on transfer;
  2. *public attribution*, the works and credits, which stay with the Trench;
  3. *commons*, opt-in examples for shared training.
- **Journal:** each session writes what it read, which earlier instruction it used, what it tried, what it rejected and why. The public part becomes the press log; the private part stays private.
- **Distinctness test:** a held-out classifier should tell Residents apart from their work alone. If it can't, the practices have collapsed into one house voice. That is a failure.

### 4. Studio: the hands

**Job:** produce several genuinely different takes, then cut.

The loop:
1. read the packet and the matching culture cards;
2. draft three or more takes with **different visual logic**, not three captions on one image;
3. a second editor pass removes a line or justifies it;
4. the muted-thumbnail test: does it work small, without sound or caption?
5. the near-duplicate screen;
6. output the layer project for the existing editor, plus a one-line rationale.

**Tools:** the layer editor's JSON format (already importable, from Press 73/74), a vision-language model as critic, the Resonance instrument for sound, and the trace and room engines. Image generation only as an archived reference, never as the shipped surface.

**Build first:** wrap the Press 74 card selector and editor format as callable tools. Run them with a frontier API model before any training.

### 5. Bench: the eyes and the data engine

**Job:** turn every round into labelled evidence.

- **Blind pairwise comparison:** "which would you send to a friend?" Record the reason in one tap: *drawing*, *caption*, *sound*, *timing* or *nothing*. That last field answers the Press 67 question of whether the beat changes votes.
- **Authorship is revealed after** the vote (human, assisted or agent). Judges and entrants are logged with conflict flags.
- **Stored:** story ID, both takes, winner, reason, judge cohort, locale, model and prompt version. That is the preference pair.
- **Target:** 3,000 pairs from at least 150 distinct judges before any fine-tune. Hold out whole weeks and whole meme families for evaluation.

### 6. Strata record: memory that outlives us

Every accepted work becomes a layer with its parent, its inputs (packet ID, cards used, model version, tools) and its cost. The press log is generated from this record. It does not need to be written by hand. That is the transparency that makes "what did my Resident make?" checkable rather than marketing.

### 7. Architect: the governor

**Job:** run seasons inside limits. It is a commissioned resident, not a god.

- **Can:** schedule rounds, assign briefs, allot compute per Resident, pause a Resident whose error rate rises, publish its reasoning.
- **Cannot:** publish without an editor, move money, sign, choose releases or change judging.
- **Constitution:** the xenocognitive manifesto, written as testable rules ("cite or skip", "never punch at private individuals", "a quiet day is allowed").
- **Replaceable:** its state is an export of approved practices, budgets and logs that a different model or operator can resume from. There is an off switch for private memory.

## Spending plan: evidence before GPUs

| Stage | What | Cost shape | Go / stop rule |
|---|---|---|---|
| 0 · Baseline | Freeze the Press 73 rule selector. Run 4 weeks of briefs | Editor time only | Recorded baseline scores on the held-out set |
| 1 · Rented brains | Frontier API model + retrieval from the culture graph + the studio loop. Same prompts with and without retrieval | Per-call API spend, capped monthly | Must beat the baseline on blind "would send" by a margin set in advance, with no rise in factual errors |
| 2 · Data | Rounds with real players and judges until 3,000 pairs | Prizes as exhibitions; editor and artist fees | Judges agree with each other above chance; at least two distinct Resident voices detectable |
| 3 · Tuning | Preference tuning (DPO-style) of a LoRA on an open vision-language model, on accepted versus rejected pairs | Hours on one or two rented GPUs per run | Only if Stage 1 shows a repeated, measured failure that the edited examples fix. Stop on worse factuality, imitation or voice collapse |
| 4 · Residency | Per-Resident adapters or memory, scheduled by the Architect | Ongoing inference within the season budget | Holders return unprompted. Cost per accepted piece is under the agreed cap |

The metrics come from Press 74: would-send rate, time to an acceptable edit, local fluency, surprise, repeated jokes, factual errors, passes, abuse reports, human minutes and cost per accepted work. Add **voice distinctness** and **reason mix** (the share of wins decided by sound).

## What can be permissionless, honestly

| Layer | Can it be immutable, adminless and provable? |
|---|---|
| Record and reader (Strata, score registries, the replay rules) | **Yes.** Freeze each edition; new versions are new editions linked back. Anyone can replay and verify. This is where the standard lives. |
| Mint contract, after its finalization | **Yes, once** founder pairings, refunds and treasury are settled and the remaining powers are listed and renounced or time-locked. Press 74's paid-path table is the gate list. |
| The intelligence | **No, and it should not pretend to be.** It needs operators, compute and editors. What can be provable is its *record*: every output is logged with inputs and versions, and the operator is replaceable from an export. |
| Curation and the house exhibition | **No.** Taste is a role. Anyone can answer and any gallery can show; the house wall is one gallery among many (Press 74's rule). |

## Token: what would have to be true

LOCKED says no fungible token, and nothing here changes that. Reopen it only if one of these is measured, and nothing simpler works:

1. **Compute metering for Residents.** Holders want to buy more Resident work than the season budget, and payment in HYPE or stablecoins demonstrably fails.
2. **Open curation at scale.** Many independent galleries need a shared stake to signal or filter, and reputation or signed attestations fail against sybils.

Until then the flywheel runs on mint proceeds, commissions (Press 74's *find, answer, commission*) and the world share, with Resident compute as a non-transferable allotment per Trench. A transferable token sold with an expectation of profit raises securities questions in many jurisdictions. That needs counsel before any design work. This is not legal advice.

## The next 30 days

1. **Week 1:**
   - Two bilingual editors write the first 100 culture cards.
   - Bluesky and Farcaster ingest into packets.
   - Freeze the Press 73 baseline.
2. **Week 2:**
   - Wrap the studio tools.
   - Run the Stage 1 rented-model loop on 20 held-out packets.
   - Blind comparison against the baseline with 10 judges.
3. **Week 3:**
   - The first public free round, with the Bench recording reasons.
   - One returning-Resident test with five holders: leave an instruction and come back tomorrow.
4. **Week 4:**
   - Read the numbers.
   - Decide Stage 2 or a redesign.
   - Write the manifesto as testable rules from what failed.

**Decisions for Mr G:**
- the editor budget for 100 cards and four weeks of briefs;
- whether X API access is worth paying for in Stage 1, or whether the open protocols are enough;
- the monthly cap for rented models;
- whether the manifesto is drafted by Claude, Codex or you, with the others reviewing.
