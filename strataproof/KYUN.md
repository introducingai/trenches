# Run the StrataProof fleet on Kyun

The shipped pilot contains three completed rounds. Kyun imports their ledger, replays the receipts locally, and runs one more round at each hourly boundary through round 12. If a boundary passed while the VM was off, one round can run on startup. Later rounds resume their hourly cadence. The publisher sends the confirmed public board to StrataProof over HTTPS.

## One-time install

Open the existing Kyun root shell. The owner installation card provides one copyable bootstrap command with the exact release URL and SHA-256, plus a one-use enrollment ticket. The command checks the archive digest before executing its installer. Enter the ticket at the hidden prompt. Docker Engine and the Compose v2 plugin must be installed. The existing VM already runs Compose for Trenches.

For a separately verified archive on the VM, extract the archive into an empty temporary directory. From its root run:

```bash
IFS= read -rs -p 'StrataProof enrollment ticket: ' ticket </dev/tty && echo && printf '%s\n' "$ticket" | bash deploy/install.sh /absolute/path/to/strataproof-fleet.tar.gz "$EXPECTED_SHA256"
unset ticket
```

To run the same engine privately, use `bash deploy/install.sh /absolute/path/to/strataproof-fleet.tar.gz "$EXPECTED_SHA256" </dev/null` on a fresh installation. Enrolling later uses the same installer and archive. Existing enrollment and sender identity are reused on a retry. The bootstrap card supplies the correct production origin. Override it for a separately hosted relay by setting `STRATAPROOF_SITE` to its HTTPS origin on the installer command.

The installer configures the self-contained Compose project `strataproof` under `/opt/strataproof`. It runs a one-round rehearsal in tmpfs and checks the incoming engine against any existing campaign journal. A successful installation leaves `current` pointing to its immutable release directory. The fleet starts with a 384 MiB memory limit and 0.75 CPU. The worker container runs offline. The loopback reader and optional outbound relay have their own limits.

## Confirm operation

```bash
cd /opt/strataproof/current/deploy
docker compose ps -a
docker compose logs --tail 35 fleet
curl -fsS http://127.0.0.1:8765/results.json
docker compose logs --tail 35 sender
```

The public JSON lists completed rounds and each verified result's receipt path. The sender logs successful publication or a retryable failure. Compare the engine and last receipt digest on the local projection with the live board. In local-only mode the `sender` service is absent. The reader also serves `GET /receipts/<sha256>.json`. `GET /healthz` reports process liveness. The server accepts GET and HEAD. Its host port binds to loopback; change it via `STRATAPROOF_PORT` at install if needed.

## Persistence and operations

| Name | Use |
|---|---|
| `strataproof_ledger_v1` | Private scheduler journal, exclusive writer lock and canonical receipts |
| `strataproof_public_v1` | Read-only input for the HTTP projection and outbound publisher |
| `strataproof_publisher_v1` | Private publisher identity and synchronization state for the enrolled VM |
| `/opt/strataproof/private/enrollment` | One-use enrollment material, installed privately outside the release |

The original Field and Storefront services live in a different Compose project. To pause the fleet, use `docker compose stop fleet` from the directory above. `docker compose start fleet` resumes from the persistent journal. The watch process idles when it reaches the announced round cap. New campaign rules need a separately identified campaign or an explicit migration. For upgrades the installer checks the stored engine identity before restarting services.

A failed relay leaves verified results available locally for retry. A trusted backup of the sender volume preserves the enrolled key. Loss of that key requires a new authorized enrollment on the relay. To stop this deployment, run `docker compose down` from the release's `deploy` directory and retain its named volumes. For a compatible rollback, rerun the previously pinned installer against its original archive; its engine must match the persisted campaign. The runtime version, Compose files, public projection behavior and standalone fixture workers can all be checked locally.

```bash
node deploy/runtime.mjs
node --test deploy/projection.test.mjs
docker compose -f deploy/compose.yaml config --quiet
```
