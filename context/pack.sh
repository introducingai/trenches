#!/usr/bin/env bash
# Builds dist/trenches-pack.md: one file to attach in any chat that can't read the repo.
#   ./pack.sh          core + canon + working files (default)
#   ./pack.sh core     NOW, LOCKED, DECISIONS, GLOSSARY only (small models, quick asks)
set -euo pipefail
cd "$(dirname "$0")"
mode="${1:-full}"
core=(NOW.md LOCKED.md DECISIONS.md GLOSSARY.md)
full=("${core[@]}" MAP.md listening-coast.md canon/spine.md canon/traits.md ROUTING.md HANDOFF.md)
if [ "$mode" = core ]; then files=("${core[@]}"); else files=("${full[@]}"); fi
mkdir -p dist
out="dist/trenches-pack${mode/full/}.md"; out="${out/core/-core}"
{
  echo "# The Trenches: context pack ($mode)"
  echo "Built $(date -u +%Y-%m-%dT%H:%MZ) from context/ at $(git rev-parse --short HEAD 2>/dev/null || echo 'no-git')."
  echo "NOW, LOCKED and DECISIONS are true. Anything you remember from elsewhere is unverified."
  for f in "${files[@]}"; do printf '\n\n---\n<!-- file: context/%s -->\n\n' "$f"; cat "$f"; done
} > "$out"
grep -q "NOT YET EXPORTED" canon/traits.md && echo "warning: canon/traits.md is still a placeholder (export the Trait System Doc)" >&2
bytes=$(wc -c < "$out")
echo "$out  ${bytes} bytes  ~$((bytes/4)) tokens"
