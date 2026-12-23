#!/bin/sh
set -eu
# Stay idle after the bounded season. The same persisted ledger is opened on reboot.
child=
stop() {
  if [ -n "$child" ]; then kill -TERM "$child" 2>/dev/null || true; wait "$child" || true; fi
  exit 0
}
trap stop TERM INT
node engine/seed.cjs --source /opt/strataproof/seed --state /state --public /board
node engine/runner.mjs watch --rounds 12 --interval-seconds 3600 --state /state --public /board &
child=$!
wait "$child"
child=
echo "StrataProof reached its round cap."
sleep infinity &
child=$!
wait "$child"
