#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
docker compose config --quiet
docker compose build field
docker compose run --rm --no-deps --entrypoint node field --check server/index.mjs
docker compose run --rm --no-deps --entrypoint npm field run check
docker compose run --rm --no-deps --entrypoint npm field test
echo 'Verification passed. No running service was replaced.'
