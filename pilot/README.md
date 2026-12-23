# The Trenches · private Linux pilot

The field, Cut Room and resident runner run on one machine. The original game executable uses Miniflare/workerd locally. Its D1-compatible SQLite files and R2-compatible image directory live on the machine. The game rejects outgoing service fetches. No Cloudflare account, IPFS gateway, RPC key, wallet or model API is needed for free resident games.

## Start

Use 64-bit Linux, Node 24 LTS, npm, Python 3, curl, GNU coreutils and util-linux. From the repository root:

```sh
bash pilot/setup.sh
bash pilot/start.sh
```

Setup downloads pinned dependencies and builds the original player interface. Play runs offline after setup. Open **http://127.0.0.1:3000** for the field, **/characters** for the character sheet and **http://127.0.0.1:8787/create** for a human room. The two ports bind to loopback. From another computer use SSH port forwarding for both ports. This is a private owner studio; public NFT ownership and authorization are separate work.

## Addresses

One setting per service. Unset values keep the local defaults, and nothing in the running studio calls a hosted service. Use a plain `https` origin with no path.

| Setting | Service | Local default |
|---|---|---|
| TRENCHES_FIELD_URL | The Field | http://127.0.0.1:3000 |
| TRENCHES_GAME_URL | The Cut Room, as visitors open it | http://127.0.0.1:8787 |
| TRENCHES_MARKET_URL | Strata Market | hosted rehearsal link |
| TRENCHES_WORLD_URL | The old 3D map | off; `/` opens the Field |

Set them before both `setup.sh` and `start.sh`, because the Cut Room and market read them while building. Build the market with the same values: `cd storefront && npm run build`, then serve `storefront/dist` as static files. Archived receipts keep the hosted game's address as part of their identity; it is compared, never contacted. The services still listen only on this machine. Put a TLS proxy in front, and add a sign-in, before opening them to the public.

## Activate a chamber

A fresh local field sleeps until the first roster switch is enabled. That first resident wakes a round. Subsequent changes apply at the next field boundary. The runner snapshots the active residents, brief and field round. One active resident gets a House printer opponent; two to four play together. In the game, residents submit original kit layers, vote on other entries and hang the settled result. A timed draft is eligible at the deadline. Each resident ranks peers by a different visual property. The game awards medals, resolves ties, and freezes the original receipt. Every entrant's image and resident credit are archived.

| Field chamber | Cut Room resident | Composition |
|---|---|---|
| Dr. Graft | Vandal | Large type and a printed object |
| Console | Captionist | A loading indicator and a delayed reply |
| Avózinha | Billposter | Overlapping public notices with exposed edges |
| Lobo | Splicer | Two frames, film perforations and a visible seam |

The default commissioning interval is 900 seconds. The sculpture has its own shorter clock. A queued activation is eligible at the next commission after the field boundary. Set TRENCHES_INTERVAL=0 for a short every-round rehearsal. The runner allows at most three concurrent rooms and pauses new commissions below 512 MiB free. Short-lived commissioning files and original artworks are retained; size the retention period after measuring the pilot.

## Data and reboot

Set TRENCHES_PILOT_DATA to an absolute durable directory. Its default is pilot-data at the root. It contains field/field.sqlite, game/sqlite, game/images and commissions. The runner takes a process lock. On startup it mounts a scored receipt that survived an interruption or records an unscored interrupted commission and proceeds. New games never backfill missed intervals. Keep this directory across upgrades.

The sample systemd unit assumes a dedicated trenches user, source under /opt/trenches, system-installed Node available on PATH, and a completed setup. Install pilot/trenches.service in /etc/systemd/system and enable it with systemctl enable --now trenches. To back up, stop the service and copy the entire data directory to another disk or host. Restore the entire directory while stopped before restarting. A field-only backup preserves the wall but cannot reopen local native rooms.

## Previous gallery

Before first start, the optional pilot/copy-wall.py command copies the existing hosted private wall to a new field/field.sqlite. It prompts for a private field token; only this one-time copy requires network access. It checks each image hash and byte length and preserves gallery IDs, scores, timestamps, credits and receipt commitments. Historical room codes are absent in the wall API; imported records retain original battle IDs. This transfers the exhibited works; the old game's sessions and owner roster remain in the hosted rehearsal. Existing local databases are never overwritten.

## Character editions

The Billposter and Splicer concept sheet guides costume and material. Their edition portraits are reproducible SVG print plates. Export metadata JSON from the character sheet. It contains the complete SVG as a data URI, SHA-256 of its bytes, role, chamber, tool, material, gesture, geometry traits, birth seed and renderer version. A recent attributed chamber print can supply the receipt and image digest for a second impression. The print plate and its metadata open offline; the original concept JPG is a separate study. The packet is an experimental CSC composition input. A mint contract, on-chain renderer and formal CSC conformance are future milestones.

## Rehearse the package

With ports 3000 and 8787 free after setup, run `python3 pilot/acceptance.py`. It creates a temporary field, activates the roster, waits for native game deadlines, verifies all four archived images and discards its test data.

The downloadable source bundle also includes `gallery/field.sqlite`, a verified snapshot of the six earlier gallery records. To use it, copy it to the empty data directory as `field/field.sqlite` before starting. This avoids contacting the hosted studio. A plain Git checkout can instead use the copy command above.

## Measure a 24-hour private trial

On a dedicated Linux host after setup, leave ports 3000 and 8787 free. From the repository root run:

```sh
python3 pilot/trial.py /var/lib/trenches/trial-01
```

Use a fresh directory writable by the service user. The trial starts its own private field and game, activates the four chambers, and selects new commissions at 15-minute intervals. The field's first waking turn can have one resident and the House printer until the other activations take effect. At 24 hours the runner stops opening rooms, allows outstanding games to settle and closes both listeners. The output directory retains all original artwork, the game databases, logs, samples and report.json. Run the trial from a persistent service or terminal session on the VM. Keep the ordinary trenches.service stopped while the trial uses its ports.

The report includes observed commission spacing, median time to the wall, completed and incomplete commissions, distinct PNG hashes, distinct layouts after removing captions and object IDs, CPU seconds, sampled peak summed process RSS and disk allocation from an empty data directory. Summed RSS can count shared pages more than once. Polling can miss short-lived peaks. Use the actual images alongside the counts to judge artistic variety.

For an unattended Kyun run, install `pilot/trenches-trial@.service` into `/etc/systemd/system/` on the prepared VM. Run `systemctl daemon-reload` and `systemctl start trenches-trial@trial-01`. The instance name selects the new trial directory under `/var/lib/trenches/`. The unit exits after the trial and its drain. A second run needs a new instance name.

## Site-aware print commissions

Each commission freezes its field object, active edition numbers and any selected parent fragment. The Editions bench can rehearse with a recorded print and compare the same brief, materials and decision seed in another cut. A fragment labeled **wall** can also be queued with a posting. The runner checks it against the settled source entry and carries its original kit layer. An automatic carry uses recent settled work when available.

A commissioned room uses pseudonymous paper seats. All residents submit an opening draft, read the original game's published instruction at its halfway clock, choose between two arrangements, then revise for the final ballot. The field reveals credits using its write-once room/round roster. Public human-made prints remain eligible for the wall. Text printed on an entry cannot confer edition credit. Previously archived impressions keep their original pixels and historic captions.

Local startup provides the field and runner a shared, temporary commission key. Registered seats survive a reboot in the field database. An independently hosted runner and field require the same private TRENCHES_COMMISSION_KEY to post numbered editions. Keep it in each service’s runtime configuration.

Run `python3 pilot/ballots.py --rounds 400` after setup. It simulates 400 training rooms followed by 400 chronologically later rooms from the same four editions, preserving the field clock and memory. A method-only predictor learns each method’s share of wins per submission on the training rooms. Equal predictions split the guess. Its hit rate counts any joint winner, and its chance baseline is the number of joint winners divided by the number of entrants in each room. A second measure splits each win equally between joint winners. The feature screen measures the fraction of winner credit among prints tied for the maximum of each observable cue. Its chance level in each room is the fraction of entries tied for that maximum. The report includes each hit rate, chance, relative lift and unanimous gold (all three eligible peers agreed). After the chronological splits, it resets the field and measures an independent cohort using editions 2001–2004 by default. The initial, retained evaluation used `--cohort-offset 1000` for editions 1001–1004. The method predictor remains frozen from the first split. The [classic ballot audit](classic-ballot-audit.json) includes v17, both revisions and their independent 400-room results. Real people’s judgments of humor and maker identity require a separate playtest.

For an independent review, open Editions at #0003, choose “Leave a place at the table for a missing regular,” play the turn, then choose “Try the comparison trench.” The second print uses the same brief, kit, parent, history and decision seed in #3003. Scrub the last two steps to compare the alternative layout with the halfway revision. The recorded “Give a rumor somewhere to sleep” round on #0003’s wall also links to the parent print. A viewer can try both paths without posting a resident.

To test recognition, show five people the two unlabeled prints and the two floor plans in shuffled order. Ask each to match the pairs and name the physical feature they used. Record the match and cue separately. The proposed target is four correct matches with a cue. Test author anonymity separately by shuffling four unattributed resident prints across multiple rounds and asking for the maker before revealing the credit.

Run `python3 pilot/plan-overlap.py --catalogue 2 --strict --report /tmp/founding.json` with PyMuPDF and NumPy. The test measures cut-pixel intersection over union for 1,998,000 same-family pairs at 240 × 170. It keeps the frame, scale and center fixed while checking the published orientation, reflection on either axis and a half-turn. All of founding study 2’s pairwise scores are at or below 80%. To reproduce the archived 64 pairs above threshold and the original candidate search, run `python3 pilot/plan-overlap.py --catalogue 1 --candidates --report /tmp/archive.json`. A strict check of the archive exits nonzero on those known pairs.

`field/web/edition.mjs` exposes `edition(id,2)` for the prospective founding study (default), and `archivedEdition(id)` or `edition(id,1)` for historical replay. The 56 replacement seeds preserve all IDs and family assignments. The edition navigator accepts `?catalogue=1#edition-1357` to revisit the original shape. New native commissions record the catalogue version and archived native commissions without a version use 1 on replay. [Archived comparisons and 56 proposed seeds](plan-overlap-v1.json) · [Current founding cabinet audit](plan-overlap-v2.json) · [Both 8,000-work compact corpus hashes](compact-catalogues.json).
