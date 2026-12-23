#!/usr/bin/env bash
set -euo pipefail
# Run from the repository root. These tests create disposable keys and local EVMs.
: "${ANVIL_BIN:?set ANVIL_BIN to the pinned Anvil executable}"
export ANVIL="$ANVIL_BIN"
"$ANVIL_BIN" --version
openssl list -signature-algorithms | grep -F 'ML-DSA-65' >/dev/null
cd strataproof
for pkg in pq01/ownership pq01/press pq01/recurring pq03/zknox; do
  npm ci --prefix "$pkg" --ignore-scripts --no-audit --no-fund
done

npm run check
# This includes the engine, server, relay and deploy suites from npm test plus
# tracked nested round, Kyun, marketplace, receipt and benchmark tests. The
# historical shell test runs separately on a host supporting user namespaces.
mapfile -d '' tests < <(git ls-files -z -- '*.test.mjs' ':!pq01/kyun/shell-isolation.test.mjs')
(( ${#tests[@]} > 0 ))
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
node --test --test-concurrency=2 --test-reporter=tap "${tests[@]}" | tee "$out/tests.tap"
grep -Fx '# skipped 0' "$out/tests.tap"

npm run build
node pq03/corpus/check.mjs
npm --prefix pq03/zknox run check:build
npm --prefix pq03/zknox run check:local
node pq01/adoption/contract/compile.cjs --check
node pq01/adoption/conformance/local.mjs > "$out/policy.json"
cmp pq01/adoption/conformance/local.json "$out/policy.json"
node pq01/adoption/projections.mjs > "$out/projections.json"
cmp pq01/adoption/projections.json "$out/projections.json"
