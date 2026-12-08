#!/bin/sh
# Rebuild the checked-in browser module. Install the pinned dependencies in ../press first.
set -eu
cd "$(dirname "$0")"
npx --yes --package=esbuild@0.25.12 esbuild ../press/core.mjs --bundle --platform=browser --target=es2022 --format=esm --minify --legal-comments=inline --outfile=core.mjs
