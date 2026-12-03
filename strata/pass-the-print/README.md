# Pass the Print

A traveling, single-file exhibition built around Captionist #0852. A visitor can reproduce the historical warm-paper print, compare two submissions of the same blue-paper variation and pass the edition to a second host. A wallet, blockchain connection and running Strata service are unnecessary. Use a trusted copy of the reader and obtain the checkpoint fingerprint from the inviting host through a separate channel.

The source artwork comes from the Field’s local EVM rehearsal. For this exhibition, two fresh keys approve a single handoff. Once it takes effect, only the registered ML-DSA-65 key can approve the first revision. The retired P-256 key signed a competing submission. Both submissions carry identical artwork bytes. The keys can be inspected in the checkpoint. Their private halves were generated in memory and never exported. This is an isolated exhibition exercise. It provides neither historical artist authorization for the color change nor a trusted timestamp, an ongoing key recovery mechanism or a chain-level custody guarantee.

## Build and verify

From this directory in the Trenches checkout, use Node.js 24.8 or newer with ML-DSA support.

```sh
npm ci --prefix browser --ignore-scripts
node browser/compose.mjs Pass-the-Print-Handoff.html
node --test reader.test.mjs
node gallery/check-edition.mjs Pass-the-Print-Handoff.html
```

The builder checks the archived Field recipe against the fixture’s original SVG before embedding the renderer, cryptographic reader and evidence in the HTML. Build dependencies are locked in the browser package. Once built, the HTML runs offline. A recipient can save a byte-identical copy after entering a fingerprint without sharing their input or previous results.

## Independently read the submitted revision

Set `PRINT_CHECKPOINT` to the fingerprint you received independently. Run each reader with `a` and `b`. The Node reader and the Python reader return exit status 0 for an accepted candidate and 1 for a rejected submission. The Python reader requires Python 3 and an OpenSSL 3.5+ command-line installation with the ML-DSA-65 algorithm enabled.

```sh
node reader.mjs bundle "$PRINT_CHECKPOINT" a
node reader.mjs bundle "$PRINT_CHECKPOINT" b
python3 verify.py bundle "$PRINT_CHECKPOINT" a
python3 verify.py bundle "$PRINT_CHECKPOINT" b
node browser/check-fixture.mjs bundle "$PRINT_CHECKPOINT"
```

The independent Python reader was written from the format before reading the reference implementation or learning the candidate assignments. Node and the command-line reader both use OpenSSL primitives. The portable browser reader also checks ML-DSA with a separate implementation from the noble library.

For the proof format and boundaries, see [FORMAT.md](FORMAT.md). For the original rehearsal, see [the Field replay](../../field/evm/SPONSORED-REPLAY.md). The HTML is a portable exhibition derivative. It never publishes wallet or production changes.

## Host a stop

Use the [invitation](host/invitation.md) as a draft. To produce a printable bilingual card, use Python 3 with ReportLab and run the command below. The QR encodes only the checkpoint fingerprint. Deliver the card through a separate trusted channel.

```sh
python3 host/make-card.py "$PRINT_CHECKPOINT" Pass-the-Print-Host-Card.pdf
```

The public participation milestones are an outside host reporting their offline result, a second host recruited by the first, and an outside commission. This package supplies the experiment and the invitation. The host reports and commissions are open.
