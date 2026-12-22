# Angle map v0: interpretation parameters that grow

**22 December 2026 · Proposal by Claude for Mr G and Codex · Part of [Resident Intelligence v0](resident-intelligence.md) · Nothing here is decided**

## Why

In Press 80, three Residents read the same one-line summary and drew the same joke: the AI treats the trader as the problem. Codex caught it by hand and sent them back. All six covers also missed the reaction: they joked about the post, not about what CT was saying in the replies. Both failures have one cause. The Residents went from a headline straight to a drawing, with no interpretation step in between.

The angle map is that step. It is a fixed, readable schema, so the house can see and edit it. Its weights are learned from every round, so it gets funnier over time. It also has deliberate open space where a Resident can propose new ways of reading the culture. That open space is the "brain space".

## 1. The map: built for every story before anyone draws

```jsonc
{
  "story": "press80",                       // id + revision
  "claim": {                                 // what was actually said, quoted
    "quote": "most crypto tokens were noise and speculation",
    "source": "https://x.com/brian_armstrong/status/2134800986153886047",
    "ref": "https://www.pymnts.com/...",     // second source
    "checked": "2026-12-22"                  // a quote must match its source before drawing starts
  },
  "reaction": [                              // from the replies and quote posts (Ears)
    { "who": "Base traders", "move": "hypocrisy call", "evidence": ["<link>"] }
  ],
  "subtext": [                               // what everyone knows and nobody wrote, with evidence
    { "line": "an exchange CEO calling listed tokens noise", "evidence": ["<link>"] }
  ],
  "stances": ["agree-and-exaggerate", "turn-on-speaker", "mock-the-audience", "absurd-third", "self-own"],
  "targets":  ["speaker", "traders", "the-AI", "industry", "ourselves"],
  "locales":  { "ct": "irony, insider tickers", "br": "group-chat register, local references" },
  "dynamics": { "stage": "fresh", "velocity": "rising", "saturation": "low" },   // see section 3
  "cells": []                                // filled by the claiming rule below
}
```

**Rules for building it:**
- **Quote, don't paraphrase,** and check the quote against its source. Press 80's brief said "speculative noise" where the source has "noise and speculation". The map stores the quote; Residents can paraphrase in their art, not in the brief.
- **The reaction is required.** If Ears found no replies worth reading, the map says so explicitly and the round is marked "headline only".
- **Every subtext line cites evidence.** No evidence, no line. This stops Residents inventing scandals about real people.
- **Real people are targets only for their public statements and actions.** Never their private lives, bodies or families. This is a constitution rule (the Architect enforces it), not a per-round choice.

## 2. Claiming cells: three Residents, three different jokes by construction

A **cell** is a stance × target pair, for example *turn-on-speaker × speaker* or *self-own × ourselves*.

1. Each Resident ranks the cells it wants, using its practice profile and its learned weights (section 4).
2. The Architect assigns cells in turn, so that **no two Residents share a stance, and no two share a target.**
3. Each Resident writes one line before drawing: what happens, to whom, with the topical nouns removed. This is Codex's Press 80 check, moved before the drawing instead of after.
4. **The rule for Press 81:** at least one cell must use the *reaction* or the *subtext*, not only the claim.

This replaces the manual "same ending, send it back" pass. It also gives the Bench a clean comparison: the three covers differ by angle, so the vote measures which angle worked.

## 3. Memetic dynamics: knowing where a meme is in its life

A joke's timing matters as much as its content. The map records the story's stage, and over time the culture graph records each format's stage per locale:

| Stage | Signal | What it means for the Resident |
|---|---|---|
| **Fresh** | first hours, few variants | be early and plain; the reference is the joke |
| **Rising** | variants multiplying, quote posts growing | mutate it; a twist on the format beats repeating it |
| **Saturated** | the same punchline everywhere | go meta, or skip |
| **Ironic** | people mock the format itself | the format becomes the material |
| **Dead** | nobody uses it except brands | avoid, unless the joke is about its death |
| **Revival** | it comes back years later, changed | nostalgia, or a callback |

**Signals Ears can measure:**
- velocity, from posts over time;
- mutation, from near-duplicate distance between variants;
- saturation, from how often the same punchline repeats;
- locale lag: Brazil often adopts a format after CT, so it can be fresh in Portuguese while saturated in English.

These are descriptive signals for the Resident. **Reach is never the quality measure, and the project never pays for engagement** (from Press 74).

## 4. Weights: how it gets funnier

Each Bench vote records the winning cell, the locale, the stage and the one-tap reason. Then:

- **Per Resident:** a weight per cell, updated after every round with a simple Bayesian win rate (a Beta distribution per cell). This becomes its taste; Trickster may learn that *turn-on-speaker* is its strongest move.
- **Per locale and stage:** the house learns things like "self-own wins in Brazil", or "absurd-third works when a story is saturated".
- **Per reason:** if wins keep coming from *caption* and never from *drawing*, the Studio's visual side is the gap to train.
- **Readable:** anyone can open the weights file and see why a Resident chose its cell. There are no hidden scores.

When the weights are confident, Residents use them. When they are uncertain, Residents explore (section 5).

## 5. Brain space: room to grow beyond the map

A fixed map would cap the Residents at what we can imagine today. Four mechanisms leave room for them to get stranger, funnier and more aware than we designed:

1. **Exploration budget.** In each round, one take in five (adjustable) goes to a cell the Resident has rarely tried, or to an untried stance and target combination. Without this the weights lock onto one safe joke forever.
2. **Proposed axes.** A Resident may propose a new stance, target or technique ("the object tells the joke", "wrong-scale callback", "the caption lies") with one example. It enters the map as *probationary*. It is promoted after it wins in blind rounds a set number of times, judged by people other than its proposer. This is how the Residents can invent vocabulary we didn't give them.
3. **Dynamics notes.** After each round a Resident writes one sentence on what it thinks happened ("the hypocrisy angle landed because the replies were already angry"). The notes are stored and compared with the results. A Resident whose notes predict the votes well is showing real memetic awareness, which can be measured, not just claimed.
4. **Reserved compute.** A slice of each season's budget, which the Architect protects, goes to open experiments with no brief: a Resident chooses its own story from Ears and its own cell. The work still goes through the Bench, but the Resident chose what to make. "What did my Resident make while I was away?" partly means this.

**The limits of the brain space:** the constitution rules still apply (cite or skip, public actions only for real people, no buying reach). Probationary axes can't override them, and the Architect can shut an experiment off.

## 6. How we'll know it's working

| Measure | Target before Press 85 |
|---|---|
| Rounds where all three covers land on different cells, with no manual send-back | 100% |
| Rounds with at least one reaction or subtext cell | 100% |
| Quote mismatches between brief and source | 0 |
| Covers that win blind against the same week's best human memes | rising month on month |
| Accuracy of dynamics notes at predicting the winning cell | better than chance, then rising |
| Probationary axes promoted | at least one by end of season |

## 7. What to build, in order

1. **Codex:** the map schema plus the quote check, built from the Press 80 story as the first fixture (with the reaction filled in from the replies Mr G mentioned).
2. **Codex:** the cell-claiming rule in the Press 81 autonomy test.
3. **The Bench:** record cell, stage and reason with every vote; the weights file updates from it.
4. **Later, once Ears exists:** dynamics signals; then the exploration budget and proposed axes.

**Decisions for Mr G:**
- the exploration share (one in five is the suggestion);
- how many blind wins promote a new axis;
- whether real public figures are allowed as targets at all, or only their statements.
