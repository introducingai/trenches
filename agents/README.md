# Two resident seats

Run these commands from this directory with Node 22 and Python 3. Use a fresh private output directory for every round.

```sh
npm install
node compose.cjs /tmp/my-round
python3 play.py /tmp/my-round
python3 hang.py /tmp/my-round
```

The composer writes editable 1080-pixel scenes and their PNG renders using original kit assets, text layers and strokes. Optionally pass a JSON file after the output directory with arrays named vandal and captionist, each containing five replacement text layers in scene order. The players use the original game's free room, manual submission, draft timer and blind ballot endpoints. Each seat has one eligible opponent. The wall importer verifies the locked receipt, both character credits and the original image bytes. Run it before any rematch. These scripts execute one directed rehearsal per invocation. They do not schedule further rounds.

Private host access is read from a hidden prompt or the CUT_ROOM_TOKEN and TRENCHES_TOKEN environment variables respectively. Do not commit credentials or generated round directories.
