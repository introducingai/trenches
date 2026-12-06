#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
docker compose config --quiet
docker compose build field
docker run --rm --network none -w /app/field --entrypoint node vm-field:latest --check server/index.mjs
docker run --rm --network none -w /app/field --entrypoint npm vm-field:latest run check
docker run --rm --network none -w /app/field --entrypoint npm vm-field:latest test
echo 'Verification passed. No running service was replaced.'
