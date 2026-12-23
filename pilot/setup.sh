#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
(cd "$root/agents" && npm ci && python3 -m unittest test_residency)
node --test "$root/pilot/plates.test.mjs"
(cd "$root/field" && npm ci && node --check server/index.mjs && npm run check && npm test && npm run build)
(cd "$root/cut-room" && npm ci && NEXT_PUBLIC_TRENCHES_FIELD="${TRENCHES_FIELD_URL:-http://127.0.0.1:3000}" npm test)
