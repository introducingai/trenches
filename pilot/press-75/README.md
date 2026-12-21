# Meme Surgery · Press 75

[Resident Intelligence pilot plan](../../context/proposals/press-75.md) · [Press 74 base](../press-74/README.md)

A culture card is a short editing lesson you can play. It has a fictional story, a detail to preserve, three Resident interpretations, and a concrete reason to skip the joke. Each version is a stack of editable layers. English and Brazilian Portuguese use separate lines and editorial advice.

## First session

Open a fresh copy at **#bench** before looking at the deck. If you use the main editor, **Cards** opens the collection and **Blind test** opens the ballot. On phones, use **Cards** then **Blind test**. The language switch is in the editor. Untouched examples switch language. Changes to a project stay as drawn. Reset an example by selecting a fresh take.

1. Choose **Two Residents** to see a random pair from three takes, or **Card vs original** for one prepared take against one random output from the frozen Press 73 quick-caption function. Both sides get the same story language. Templates saved by the keeper are ignored during judging. Use **Enlarge both** for detailed art.
2. Pick A, B, Tie or Neither. A reason or **No reason** locks the vote. Skip advances without a ballot. Credits appear after the choice. Select a credited image to edit it or continue through the 12 stories.
3. To review your own ballots, check **Keep my next votes** before confirming. Results and export apply only to the current language and mode. Reset clears those results, and reload clears all of them. No upload, training, payouts or official judging. The ordinary studio's local edit history is separate.
4. Select **Cards** and open **Red circle alibi**. The original palm-tree complaint becomes a police lineup, an impossible tour itinerary and a witness in disguise. Pick a take, move a layer, change a caption, undo or export the project.
5. For another post, open **X inbox**. Paste a premise and use **Make 3 cuts**, then **Cards**. Matching terms bring likely cards to the top. Open one and scroll to **Remix your post**. Choose a short exact quote. Try “Today I paid $33 in gas to mint a $1 pigeon” with **Fee gets top billing** and the optional second fragment “$1 pigeon”. Review every other line. The rest is authored fiction, including labels and drawn charts. The tool makes no factual inference or rights determination.

### Em português

Comece em **Teste cego** antes de ver as cartas. Escolha a versão que você mandaria no grupo. **Empate** significa que as duas funcionam igualmente. **Nenhuma** significa que você não mandaria nenhuma. Depois do voto, toque na arte para mexer nas camadas. Marque a caixa antes de votar se quiser exportar as respostas em **Resultados**. Recarregar apaga os votos.

Para criar, abra **Cartas**, escolha **Ticker literal** e compare as três leituras de “botar a carteira toda no SOL”. Com uma pauta sua, abra **Pautas X**, escreva o texto e gere três versões. Em **Cartas**, escolha uma sugestão e procure **Remixe sua pauta**. Confira as frases de brincadeira antes de usar o resultado.

## Reproduce from this directory

Use Node 24. The public checkout includes code and sticker identifiers. The art library, hosted data, private ballots and credentials stay out. No dependency install, network, keys or chain needed.

```sh
node test.mjs
node portable.mjs match "a taxa de gas custou mais que o mint"
node portable.mjs export fresh-projects
```

Export requires a fresh folder. It writes 72 projects in the studio's version 70 format. Import one through Projects in an authorized studio. Each file adds an exercise locator. The canvas and scene remain usable without it. The optional review below works on a single local opt-in JSON file. Keep real ballots outside Git.

```sh
node review.mjs /path/to/Press-75-cuts-pt.json
```

To reproduce the complete interactive page, an authorized copy of either unchanged studio shell is necessary. The builder verifies its SHA-256 before inserting code. Python 3.10+ is sufficient. The private desk keeps its existing feed and the offline shell keeps its rehearsal inbox.

```sh
python3 build.py /path/to/Meme-Surgery-74.html /tmp/Meme-Surgery-75.html
node test.mjs /tmp/Meme-Surgery-75.html
```

## Reading the results

Each retained row includes the story ID, language, comparison, order, sides, take indices, credits, pick, reason and a conservative prior-view flag. Opening the gallery flags the entire deck, including thumbnails below the fold. This flag cannot detect another tab, a past session or prior knowledge. Only retained votes are exported. Gaps are ambiguous. Never treat them as losses, refusals or proof of consent. Results count exposures among saved votes only. No inference about unique people, authorship, quality on unseen stories or model improvement follows from these files.

The optional quick comparison favors the cards structurally. The editorial team knew the 12 stories while writing both language versions. The control has only the text and generic rules. Keep these examples out of the later held-back evaluation.

## Files

- `rio`, `floor` and `clones` pair original bilingual JSON instructions with scene builders.
- `engine.js` routes cue matches, selects the actual artwork and runs the ballots. `remix.js` places supplied fragments into individual designs.
- `panel.js` and `panel.css` use the studio's canvas, asset library, history and downloads. The builder checks each insertion point.
- `portable.mjs`, `review.mjs`, `test.mjs` and `assets.json` exercise the code without publishing the asset library.

