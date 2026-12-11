#!/usr/bin/env bash
# Lists repo files that still state something DECISIONS has superseded (phrases in superseded.txt).
# Skips context/, node_modules and .git. Exit 0 always; it's a report, not a gate.
cd "$(dirname "$0")"
root="$(git rev-parse --show-toplevel 2>/dev/null || echo ..)"
grep -v '^\s*#' superseded.txt | sed '/^\s*$/d' | while IFS= read -r phrase; do
  hits=$(grep -rIilw --exclude-dir={.git,node_modules,context,dist,public} -- "$phrase" "$root" | sed "s|^$root/||" | sort)
  [ -n "$hits" ] && { echo "## \"$phrase\" ($(echo "$hits" | wc -l) files)"; echo "$hits" | sed 's/^/  /'; }
done
echo "--- context/NOW.md last updated: $(grep -m1 -o '20[0-9-]\{8\}' NOW.md)"
