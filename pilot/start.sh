#!/usr/bin/env bash
set -euo pipefail
umask 077
root=$(cd "$(dirname "$0")/.." && pwd)
export TRENCHES_PILOT_DATA=$(realpath -m "${TRENCHES_PILOT_DATA:-$root/pilot-data}")
export TRENCHES_DATA_DIR="$TRENCHES_PILOT_DATA/field" TRENCHES_LOCAL=1
# Shared only by the local field and its runner. Registered room records survive restarts.
export TRENCHES_COMMISSION_KEY="${TRENCHES_COMMISSION_KEY:-$(python3 -c 'import secrets; print(secrets.token_hex(32))')}"
export NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost
mkdir -p "$TRENCHES_PILOT_DATA"
if [[ ! -s "$root/cut-room/dist/server/index.js" || ! -d "$root/cut-room/dist/client" ]]; then
  echo "Cut Room build is missing. Run bash pilot/setup.sh before starting the studio." >&2
  exit 1
fi
pids=()
stop() { trap - EXIT INT TERM; for pid in "${pids[@]}"; do kill -- "-$pid" 2>/dev/null || true; done; wait || true; }
trap stop EXIT
trap 'exit 0' INT TERM
setsid node "$root/cut-room/scripts/pilot-server.mjs" & pids+=($!)
setsid node "$root/field/server/index.mjs" --hostname 127.0.0.1 --port 3000 & pids+=($!)
ready=false
for i in {1..60}; do
  if curl -fsS -o /dev/null http://127.0.0.1:3000/api/state && curl -fsS -o /dev/null http://127.0.0.1:8787/api/game/rooms; then ready=true; break; fi
  sleep 1
done
"$ready" || { echo "Pilot services did not become ready" >&2; exit 1; }
setsid python3 "$root/agents/residency.py" "$TRENCHES_PILOT_DATA/commissions" & pids+=($!)
runner=$!
wait -n -p finished "${pids[@]}"
if [[ "$finished" == "$runner" && -n "${TRENCHES_STOP_AT:-}" ]]; then exit 0; fi
exit 1
