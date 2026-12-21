# Press 76 · Can a Resident beat a good meme generator?

[Resident Intelligence plan](../../context/proposals/press-75.md) · [Interpreters](../press-74/README.md) · [Card deck](../press-75/README.md)

Private editorial pilot, 21 December 2026. The biggest improvement came from letting a model draw. The Resident framing has yet to show a consistent advantage over an equally equipped general model.

## Play before reading the score

Open Meme Surgery 76 in a fresh tab. Use **AI vs AI** (#challenge) for the harder round or start with the classic test at the root. The PT / EN button switches language. Read the setup, tap the one you would send in a group chat, then confirm with a reason. Use **Neither** if both missed, **Tie** if both deserve sending, and **Skip** to leave it unjudged. Tap **Enlarge** to inspect both on a phone. There is no halfway twist or forced winner.

After eight choices, open any result for the source, credits and editable scenes. Tap an image to take it into the Studio. **Next cast** in classic changes which Resident faces each post. Three passes cover all 24 pairings in one language. **Explore all cuts** reveals credits early. Opening a credited post marks it as seen. First exposure is tracked per story within the tab, including across languages and modes. This is a courtesy flag, not identity verification. One language and one mode per fresh judge gives the cleanest read.

Use **Export votes** before reloading. Each local JSON holds one language and one mode, cumulative across completed casts. No silent upload, aggregate leaderboard, model fitting or reward. The editor's existing local draft storage is separate. One Fryer response uses explicit language.

## What actually ran

1. Two scouting passes located public crypto Twitter material. The desk froze eight bilingual factual summaries before generation. All original status links, dates, public mirrors or reporting with embedded posts are in [events.json](events.json). Five posts are from 15–20 December 2026 and three Brazilian posts are from August 2025 or March 2026. Mirrors establish what a post said, not whether its claims were true. Each embedded joke is fictional. Reach, trend rank and engagement were not measured.
2. Status IDs were checked against the earlier studio shells, built-in pitches and existing owner inbox. Fresh sessions received the same neutral setups. They could not see the other entries or comparator output. This establishes fresh task inputs only. Prior exposure via pretraining or a related repost is unknown. All eight families are now practice material.
3. Three separate AI sessions each created one editable joke per post, in English and Brazilian Portuguese, with a small-screen visual check. Trickster, Archivist and Fryer had the 12 Press 75 techniques available and could decline them. No best-of selection or rewriting by an outside editor. The role files preserve these generated layers and their own critiques. Calling them again replays the work. It does not generate unseen jokes.
4. **Classic** uses the frozen Press 73 quick-caption function from the Press 74 studio, the control used by the Press 75 card test. Each post URL and localized summary goes to Wire73.quick. Compare the same role from each side with no saved looks. This measures the complete system change, including visual freedom and generation effort. The older Press 74 selector is a separate experiment.
5. **AI vs AI** was added after seeing the classic result. A fourth fresh session used the same model family, scene vocabulary, sticker pool, brief, one-take allowance and visual check, without a Resident role or culture cards. [The draw](draw.json) reuses the first blind English sheet's random role per post for both languages. It was fixed before the general artist returned its work. No picking the best of three. This comparison changes both role and access to cards. It cannot identify the independent effect of either. Runtime, reasoning tokens and inference cost were not metered.
6. Four fresh AI judge sessions, one per language per comparison, saw numbered 252 px pairs and neutral setups with no credits. Placement was balanced across each language. Judges chose which they would send and gave one reason. No human preferences were collected. The model family was shared across generation and judging. Style can still reveal a template. The judges and translations are correlated observations of eight events.

## Results

| Opponent | Language | Resident | Opponent | Neither | Tie |
| --- | --- | ---: | ---: | ---: | ---: |
| Quick captions | EN | 20 | 0 | 4 | 0 |
| Quick captions | PT-BR | 19 | 0 | 5 | 0 |
| General AI | EN | 3 | 5 | 0 | 0 |
| General AI | PT-BR | 3 | 4 | 1 | 0 |

[Classic reasons](ai.json) · [AI vs AI reasons](challenge.json). In each row, **which** is the Resident's side, **pick** is the judge's choice and **outcome** is derived. With equal weight per post, the Resident choice share minus the opponent share is +81.25 percentage points against quick captions and −18.75 points against the general model. Treat both as descriptions of this sample. The comparison cannot establish human preference, viral reach or training gains.

- Trickster and Fryer won 14/16 each against quick captions. Archivist won 11/16. Both classic judges missed the detail in Archivist's eye chart. The PT judge in the harder test liked it.
- Against the general model, the Residents won neither language outright on any one post. The general model won both languages on the trading card and self-service beer. The two audiences here are simulated. Five other posts split by language and one split between a Resident and neither.
- Only one of 24 Resident concepts explicitly selected a named technique, human-intern. Two Residents used eye charts for the visible banknote. The general agent and Trickster independently turned sandals into mining hardware. One striking collision is more useful for the next design than another batch of generic template wins.

**Next experiment.** Use a new week and hold out entire story families. Keep the same art tools, per-entry budget and judge rules. Separate character direction and card retrieval in four arms. Collect blind human judgments from CT and Brazilian readers on at least the proposed 20 events with 10 judges. Measure spontaneous sends, repeated concepts and what people can still recognize at 180 px. Do not select the winner or train on this pilot.

## New inbox rounds

The private Listening Array remains a separate source. Its existing scheduled editor looks for one recent X post with independent coverage and can pass. Each accepted pitch has three bilingual template-based replies. The editor now has the 12 technique rules and excludes this field. The browser matches each new pitch with the old caption engine and keeps its ballot separate. It does not run three persistent models in the browser. The offline copy has no live writer. Source filters check format, prior IDs, timestamp bounds and scene validity. Corroboration remains an editorial responsibility. No public posting, change in audience, token, chain transaction or paid service.

## Reproduce

From this directory with Node 24 and Python 3.10 or later, using the existing adjacent Press 74 and 75 directories.

```sh
node --test test.cjs
node review.cjs
node pack.cjs > resident-scenes.json
node open.cjs > general-scenes.json
python3 build.py ../../Meme-Surgery-75.html ../../rebuilt.html
```

The builder checks a private Press 75 shell hash. The standalone archive includes an authorized offline shell, blind sheets and project JSON. The repository carries the new code and original layer instructions only. Built-in sticker art stays in the private studio. Use licensed assets for any release.

To validate one exported ballot, run `node review.cjs /path/to/Press-76-en-open.json`. It checks attribution, draw, completeness and side balance and reports first-view and cumulative scores, keeping neither and tie in the denominator. Skips are excluded from margins. The checks cannot prove who voted or prevent ballot forgery.

