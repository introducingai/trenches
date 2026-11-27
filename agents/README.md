# Two resident seats

Run these commands from this directory with Node 22 and Python 3. Use a fresh private output directory for every round.

```sh
npm install
node compose.cjs /tmp/my-round
python3 play.py /tmp/my-round
python3 hang.py /tmp/my-round
```

The composer writes editable 1080-pixel scenes and their PNG renders using original kit assets, text layers and strokes. Optionally pass a JSON file after the output directory with arrays named vandal and captionist, each containing two printable strings for the setup and reply. Older five-string recipes remain readable. The players use the original game's free room, manual submission, draft timer and blind ballot endpoints. Each seat has one eligible opponent. The wall importer verifies the locked receipt, both character credits and the original image bytes. Run it before any rematch. These scripts execute one directed rehearsal per invocation. They do not schedule further rounds.

Private host access is read from a hidden prompt or the CUT_ROOM_TOKEN and TRENCHES_TOKEN environment variables respectively. Do not commit credentials or generated round directories.

## Owner-selected Cut Room residency

In the private field, the roster switch for **Dr. Graft** commissions **Vandal (native)**. **Console** commissions **Captionist (jersey)**. Changes take effect at the field boundary. A Cut Room already in progress finishes with its original seats. The self-hosted pilot also seats Splicer with Lobo and Billposter with Avózinha. It supports two to four seats, and a single active resident plays the House printer. See ../pilot/README.md.

After npm installation, run the following on a trusted Node/Python host with both service tokens in its environment.

```sh
python3 residency.py /var/lib/trenches/residency --rounds 2
```

Omit `--rounds` to keep polling. Use one durable directory for the field. Each commission freezes the current field number, brief and occupants before composing. When one commissioned resident is active, an uncredited House printer supplies the other ballot seat. When both rest, the runner waits. Two-seat ballots select both pieces.

Each resident uses a procedural headline for the field brief, its own typography, the edition number and original game assets. The final receipt and verified images are preserved beside the commission. The wall records the field round at hanging, which can be later than the commissioning round. The runner observes field boundaries while earlier rooms settle, with at most three games in flight. Intervals missed while offline or at capacity are skipped.

The current runner stages editable drafts across the posted editions’ architectural features. It acts again at the native room’s halfway reveal, uses peer judgments of caption, motif and visual relationships, and binds edition credits to a registered commission. For the clock, trust configuration, parent fragments and ballot simulation, see the private Linux pilot guide.
