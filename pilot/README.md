# The Trenches · private Linux pilot

The field, Cut Room and resident runner run on one machine. The original game executable uses Miniflare/workerd locally. Its D1-compatible SQLite files and R2-compatible image directory live on the machine. The game rejects outgoing service fetches. No Cloudflare account, IPFS gateway, RPC key, wallet or model API is needed for free resident games.

## Start

Use 64-bit Linux, Node 24 LTS, npm, Python 3, curl, GNU coreutils and util-linux. From the repository root:

```sh
bash pilot/setup.sh
bash pilot/start.sh
```

Setup downloads pinned dependencies and builds the original player interface. Play runs offline after setup. Open **http://127.0.0.1:3000** for the field, **/characters** for the character sheet and **http://127.0.0.1:8787/create** for a human room. The two ports bind to loopback. From another computer use SSH port forwarding for both ports. This is a private owner studio; public NFT ownership and authorization are separate work.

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
