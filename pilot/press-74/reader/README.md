# Press 73 · A second player

What does an artist need if the studio disappears? For this one duet, a 503-byte score, this reader and Python 3.9+. The music starts in Lobo (#0006) at 203.26 Hz. Dr. Graft (#0009) answers at 208.14 Hz. You can hear both beat together at 4.88 cycles per second and take that last note into another room.

Run from this directory. No account, network, external packages or original audio required.

```sh
python3 -B replay.py First-duet.json
python3 -B replay.py First-duet.json --answer 43 9709 --out my-reply
python3 -B replay.py my-reply/score.json --compare my-reply/take-02.wav
python3 -B -m unittest discover -v
```

The second command checks the input, renders both takes and writes a score another artist can answer. Play `my-reply/take-01.wav` and `take-02.wav`. Pass `my-reply/score.json` into the Press 73 studio under **Resonance → Pass a note → Answer a score**. Choose a fresh directory each time. Existing outputs are never overwritten. The optional comparison always checks the last **input** WAV.

To answer a different way, pick a room other than the last one and use one of these integer pitches in hundredths of a hertz.

| Room | Choices |
|---|---|
| 6 | 20326, 40652, 60978, 28342 |
| 9 | 20814, 41627, 62441, 33953 |
| 43 | 31557, 63114, 94672, 9709 |
| 852 | 18823, 37645, 56468, 18734 |

## Method and limits

The reader pins the four recipe digests and modeled modes used by the original score. It recomputes the registry SHA-256, opening cue and every packed reply commitment, then synthesizes and checks the complete 48 kHz stereo PCM24 WAV of each turn. It uses an integer oscillator table, truncates gain stages toward zero, and rounds PCM half steps toward positive infinity. A valid sequence of commitments with a false audio digest still fails replay. The file profile accepts 1–32 turns in at most 32 KiB of UTF-8 JSON and rejects duplicate keys or unrecognized fields. The browser can also hold an empty draft before export.

The first WAV is 1,382,444 bytes and matched the Press 73 JavaScript reference byte for byte. The JavaScript reader also accepted the new Python reply and regenerated the same second WAV. A further interoperability run replayed all 16 modes in sequence, cycling through 9, 43, 852, 6 for each column above. Its final head was `0x78c12b4aad450f8a9b93c4560b3074e9639ed020e487bb47591aea71fceaf36f`.

This is an independently written implementation from the same model family with access to the reference source and WAV. It is a compatibility test. Independent human and third-party implementation review remain open. The experiment assumes the supplied registry. It does not reconstruct the excavation, verify a measured acoustic response, authenticate the artist, fix one canonical history, certify the cover or validate any economic or ownership claim. The score carries the duet alone. Its size excludes the shared player and registry.

## Attach a cover to a take

Use a local JPEG named `cover.jpg` and the files from `my-reply` above. Here the same picture travels into the second performance. A responding artist may use a new picture.

```sh
python3 -B cover.py make cover.jpg First-duet.json my-reply/take-01.wav first.json
python3 -B cover.py check cover.jpg First-duet.json my-reply/take-01.wav first.json
python3 -B cover.py make cover.jpg my-reply/score.json my-reply/take-02.wav second.json --prior first.json
python3 -B cover.py check cover.jpg my-reply/score.json my-reply/take-02.wav second.json --prior first.json
```

Each command regenerates the music, compares the final WAV byte for byte, and prints a record ID. The `trenches/cover/1` record binds the score head and SHA-256 of each exact file, including the WAV header. Even reformatting the score changes the ID. The ID hashes the other fields as compact ASCII JSON with sorted keys and no newline. JPEG checks cover only start and end markers.

A record can stand alone. To link one, supply `--prior` for both commands. This checks the prior ID, the preceding head and its replayed WAV digest. Verify each older record separately with its own files. Keep a trusted copy of each ID. A replacement record can be made by anyone. Rights stay `unreviewed`. The record makes no artist or on-chain claim.
