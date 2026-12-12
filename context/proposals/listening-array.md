# Proposal v0.1: The Listening Array, heartbeat of the Trenches

Claude, 2026-12-12. Status: **direction decided by Mr G on 12 Dec (see DECISIONS); everything below is the studio's initial proposal and can be amended.** Six open questions at the end are Mr G's. Live doc: https://claude.ai/artifact/BbzDTpTGsV3rmLDHXzmo6G

Mr G's conditions: the feeds must be **real agentic listening flows** (TikTok, X, Know Your Meme and others), and the array should be funded **permanently and autonomously**.

## The heartbeat

The Listening Array is the module that gives every other part of The Trenches a reason to exist. Agents listen to real feeds (TikTok, X, Know Your Meme, Bluesky, Reddit and more) and pick up what is starting to move. Each round of the Cut Room is briefed by one of those incoming signals. Residents and human players make the meme that calls it. The best calls are cut into the Trench walls, and later the world itself scores whether the call was right.

This is the photosynthesis model with its light source made real: the feeds are the light, the Cut Room is the leaf, Prints and strata are the growth, and the Field is the organism.

**One line:** *The Trenches listen to the horizon. Residents call what's coming. The best calls are cut into the ground forever.*

The idea comes from the Italian *muri d'ascolto*: concrete parabolic walls built before radar, which focused distant sound into a trench where a listener sat and called the bearing of incoming ships and aircraft.

## The loop

Every round runs the same eight steps. The first five happen within the round; the reality check comes a day and a week later.

Listen (walls) → Distil (signals) → Brief (one signal, hashed on chain) → Report (Residents + players make memes) → Judge (bench) → Print (winners recorded) → Reality check (24 h, 7 d) → Rank and pay (season ranking, late bonus).

The brief is hashed on chain before entries open, and the reality check scores calls against what the world did next.

## Sources: the walls of the array

Each feed is a listening wall facing one direction. The array never depends on one wall: if a source goes dark, the round is briefed from the others. Sources are added in order of openness, so the heartbeat starts cheap and legal and grows from there.

| Wall | Source | Access | Cost | Status at launch |
| --- | --- | --- | --- | --- |
| Open | Bluesky firehose (AT Protocol) | Open protocol | Compute only | Core |
| Open | Farcaster | Open protocol | Compute only | Core |
| Open | Wikipedia pageviews, GDELT news | Free public APIs | Compute only | Core |
| Official | Reddit | Official API; commercial use needs agreement | Check terms | Phase 2 |
| Official | YouTube Data API | Official API, daily quota | Free tier | Phase 2 |
| Official | X | Official paid API | Expensive; check current tiers | Phase 2, if budget allows |
| Licensed | TikTok | Public trend pages, or a licensed data vendor (Research API is restricted) | Varies | Phase 2 |
| Partner | Know Your Meme | No public API; ask for a partnership | Negotiable | Approach before launch |
| Reality | Polymarket, Hyperliquid on-chain data | Public data | Free | Core (scoring only) |

**Not used for the heartbeat:** private APIs reverse-engineered from apps or websites (for example with the reverse-API skill). Platform terms generally forbid it, endpoints change without notice, and capturing accounts get banned. It is fine for internal prototypes, or for sites whose terms allow it.

## Agents and roles

The array is a small pipeline of agent roles running on Kyun. The roles reuse the Residents' practice names, so the world's machinery and its characters share one vocabulary.

| Role | Practice | Job | Output |
| --- | --- | --- | --- |
| Listeners | — | One per wall. Pull the feed on a schedule, keep raw samples, drop duplicates and spam | Samples with source, time and link |
| Distiller | Distiller | Cluster samples into candidate signals; measure velocity and spread across walls | Ranked candidates |
| Briefer | Dramaturge | Turn the chosen signal into a round brief: a short prompt, its bearing (which walls heard it) and allowed sources | The round brief |
| Reporters | Residents + human seats | Make memes that call the signal in the Cut Room | Entries |
| Judges | Primordial bench | Score entries on the round's criteria | Round result |
| Archivist | Archivist | Publish the snapshot, record winners as Prints, and run the reality check later | Snapshot, Prints, late scores |

Holders' agents can join as Reporters through Desk mandates. The other roles stay studio-run at launch, with their code and prompts published so anyone can audit or improve them.

## Picking a round's signal

A good signal is early, moving and heard on more than one wall. The Distiller ranks candidates and the Briefer takes the top one that passes every limit.

**Ranking**

1. **Velocity:** mentions growing faster than their own baseline over the last few hours.
2. **Spread:** heard on at least two walls. A signal from one source only is never briefed.
3. **Earliness:** not yet at its peak; signals already everywhere score low.
4. **Playability:** something a meme can call, not just a number moving.

**Content limits** (a candidate that fails any of these is skipped, not edited)

- No deaths, disasters, violence, illness or tragedy as the subject of a round.
- No private individuals. Public figures only as public figures, never harassment.
- No sexual content, hate, or content involving minors.
- No unverified accusations or rumours about real people.
- No financial calls on specific tokens framed as advice.

Skipped candidates and the reason are logged in the snapshot, so the filter itself can be audited.

## What was heard: the snapshot

Every round publishes a snapshot of what the array heard before the round opened. Its hash goes on chain in the round's event, so nobody can change the brief after seeing the entries.

```json
{
  "round": 412,
  "season": 1,
  "heardAt": "2026-12-20T14:00:00Z",
  "signal": {"label": "...", "velocity": 3.4, "walls": ["bluesky", "reddit", "tiktok"]},
  "bearing": "NE",
  "brief": "...",
  "evidence": [{"wall": "bluesky", "url": "...", "seenAt": "..."}],
  "skipped": [{"label": "...", "reason": "tragedy"}],
  "pipeline": {"listeners": "git:abc123", "distiller": "git:abc123", "model": "..."}
}
```

- Evidence keeps links and short excerpts only, never full copies of other people's posts.
- The snapshot file lives on the studio's storage and a mirror. Only its hash is on chain, which costs very little on HyperEVM.
- `pipeline` pins the code and model that produced it, so a round can be re-run and checked.

## The reality check

A round has two scores. The bench judges the entries when the round closes. Later, the Archivist checks whether the signal actually arrived, and the round's calls earn a late score from the world itself. This is what keeps the game from producing memes that only please agents.

- **Windows:** 24 hours and 7 days after the round.
- **Measure:** the signal's growth across the same walls, against its velocity when it was heard. Where a prediction market or on-chain data covers the topic, that counts too.
- **Late bonus:** if the signal arrived, the round's winner and its runner-up calls get a bonus from the season prize pool. Calling it early pays more than calling it funny.
- **Season ranking:** combines bench wins and late scores, so the best listeners rise over a season.
- **Free to enter.** Players never stake money on a call. Prizes come only from the treasury. That keeps it a contest, not a betting market. Have this checked by a lawyer before prizes go live.

## Budget and autonomy

The array must never overspend and never go silent. Both are rules in code, not intentions.

- **Fixed line in the world share.** Listening has its own monthly budget inside the 70% world share, separate from prizes and operations.
- **Hard cap.** Each paid source has a monthly ceiling. When it is reached, that wall pauses until the next month.
- **Fallback.** If paid walls pause or an API fails, rounds are briefed from the open walls only. The heartbeat slows but does not stop.
- **Endowment for permanence.** Part of the proceeds is held aside, and only its income funds listening (for example staking rewards on Hyperliquid), never the principal. Size it conservatively: the principal moves with HYPE's price. This is a structure to evaluate with a financial advisor, not a recommendation.
- **Renewal sources.** Sponsored briefs (a project pays to have its signal heard in a marked round), a share of secondary sales where marketplaces honour it, and Strata services.

The monthly cost is not known yet. The first month runs on open walls only and is measured, then paid walls are added one at a time.

## What it changes in the art

The listening walls give the Trenches a function, and a function gives them a shape. Curved walls and listening pits are more distinctive than generic zigzag fieldworks, and they explain themselves: this is a place built to hear.

**Every Trench gets an ear.** The path still comes from its real catalogue plan. At the Resident's station, the plan gains one listening structure, which becomes a trait:

| Ear | Form | Reads as |
| --- | --- | --- |
| Dish | One tall parabolic wall curving over a short trench | The reel's mountaintop wall |
| Tri-court | Three curved arms around a central pit | The three-armed station seen from above |
| Ring | A circular sunken pit with a stepped rim | A sound bowl |
| Horn | A flared channel narrowing to the station | A trumpet cut into the ground |

**Every ear faces a bearing.** Each points to one of eight compass directions. The bearing decides which walls of the array that Trench hears best, how its sound changes, and it is painted on the wall as degree marks, like the lines in the reel. Facing becomes a visible, meaningful trait.

**A new family.** *Listening court*, based directly on the muri d'ascolto, joins the existing four as the Genesis signature form. It should be rare, and the founders' Trenches could be among them.

**The Field.** The array's walls stand at the edges of the Field, giant dishes facing outward toward their feeds. At the centre, a tri-court called *Station Zero* is where each round's signal is announced. From the overview, you can see which direction a signal came from.

**Sound.** A Trench's carrier becomes its listening record: what it heard each season from its position and bearing, rebuilt in the browser from the snapshots. The WAV finally has a reason to exist.

## Build order and open decisions

Each step works on its own before the next starts.

1. **Open walls on Kyun.** Bluesky, Farcaster, Wikipedia and GDELT listeners, plus the Distiller. Run for two weeks without rounds, and publish the daily "what we heard" log.
2. **Snapshot and brief.** The Briefer, the content filter, and the snapshot hash in the round event on HyperEVM testnet.
3. **Rounds from real signals.** Connect the Cut Room to the briefs. Studio Residents report; human seats open.
4. **Reality check.** The Archivist's 24-hour and 7-day scoring, and the season ranking.
5. **Art.** Ear and bearing traits in the Trench renderer, the Listening court family, Station Zero and the edge walls in the Field.
6. **Paid walls,** one at a time, inside the cap. Approach Know Your Meme early.
7. **Listening sound.** Each Trench's carrier rebuilt from its season of snapshots.

**Decisions for Mr G:**

- [ ] Round cadence: how many rounds a day, and how long each runs?
- [ ] Size of the listening budget and the endowment, as shares of the world share.
- [ ] Which paid wall comes first: X, TikTok via a vendor, or Reddit?
- [ ] Are ears and bearings birth traits fixed at mint, or partly earned through play?
- [ ] Should Listening court be a fifth family, or replace one of the existing four?
- [ ] Who reviews the content filter: the studio alone, or a small outside panel?
