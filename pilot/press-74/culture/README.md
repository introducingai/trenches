# Three Residents, one story

Private rehearsal • proposal • Node 22+ • offline • no dependencies

Can the same editorial fact yield three genuinely different visual jokes? A producer brings a checked story. Four original cards describe comic techniques. One is selected for the story. Trickster, Archivist and Fryer each suggest a different composition. A human artist gets the last cut.

## Try it

From this folder run

```sh
node brief.mjs
node --test culture.test.mjs
node evaluate.mjs
```

In the fictional example a bot hires another bot and the human solves 14 captchas. Try Trickster’s poster. Put the robot behind a desk. Draw the human’s visitor badge as a grid of crosswalk photos and print “14 captchas” where their name should be. Finish with “My boss asked me to prove I exist.” In Portuguese try “Meu chefe pediu prova de vida.” The badge is the joke. Test it with the caption hidden.

The directions and sample captions come from fixed cards. The source anchor is the editor’s own short detail, copied exactly. The badge idea above demonstrates the extra work the artist contributes. The output sits *before* the canvas. Treat it as a private brief and keep the normal entry checks and blind vote. This tool has no posting, payment, chain, model or network access.

## Bring a story

1. Copy `example.json` to a private folder. Supply your own approved publisher and corroborating reference lists. Use exact HTTPS origins, or `https://x.com/handle` with a specific lowercase handle for X sources. X story URLs take the form `https://x.com/handle/status/123`. Omit tracking parameters.
2. Personally check the timestamp, claim, context, correction status and distinct source. Use original EN and PT notes of up to 180 characters each, including a short clearable detail of up to 44 characters in each language. Keep private data, copied posts and unlicensed images out. Mark references `citation-only`. A different hostname alone cannot establish independent reporting. The editor supplies all trust decisions and the clock.
3. Set UTC times ending in Z. The story must already exist at review time. Review must precede or equal `asOf`. The basket sets an inclusive age limit of 1–168 hours. Include up to 500 prior selections in `history`, each with `at`, `url` and `mechanic`. The same URL or X status ID in known past selections blocks a repeat.
4. Run `node brief.mjs /path/to/packet.json`. In JavaScript, import `direct` from `./brief.mjs` and call `direct(packet)`. A `pass` gives a reason. A `review` returns source links, matched cues, recent uses and three bilingual directions. Display as plain text. Human review is required for publication. Keep all source packets outside version control.

## Add a technique

Copy a card into your own private library. Give it a unique short lowercase ID, an origin pointing to your attribution record, original wording in both languages, lowercase single-word cues and one layout per role. Each language array holds a drawing instruction followed by two sample lines. Keep the bundle below 512 KiB and 250 cards or fewer. Pass its path as a second argument to `brief.mjs`.

An editor can research a format’s history through a reference like Know Your Meme and write a new explanation of what makes the joke work. Record attribution and restrictions separately. Citation grants no training or republication permission. Keep pending or evaluation material outside the active library. Only `use=brief` and `rights=original` are eligible from `available` up to, but excluding, `until`. These are declared labels. The example cards expire on 1 January 2027, so the demo uses a fixed historical clock. Review before renewing.

## What to test next

Count distinct matching cues, capped at two per language. Subtract two points for each use of the technique in the preceding seven days, excluding the oldest boundary and including the current instant. Ties go to the first ID alphabetically. Pass if nothing scores above zero. The nearest baseline uses the same gates without the penalty.

On eight synthetic editorial decisions the baseline matches six and rotation matches seven. Rotation misses the recurring bot story where a running joke would have helped. The same authors wrote the cards and expected choices. This exercise measures policy behavior only.

For a real trial, reserve later stories before writing any more cards. Keep the artist, time budget, role, story and assets fixed across treatments. Shuffle which brief comes first. Have strangers choose between unsigned finished images or reject both. Record refusals, factual mistakes, repetition and time to an edit worth sharing. Treat passes as outcomes. Compare against a human-only pass too. Keep rights-cleared drafts and reasons for disagreement with consent. Revisit the penalty if it keeps erasing good callbacks.
