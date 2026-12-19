#!/usr/bin/env bash
# One migration and bounded, locally verified replay of each eligible receipt.
set -euo pipefail
umask 077
export LC_ALL=C
[[ $# == 0 ]] || { echo 'Usage: bash pq01/kyun/pq65.sh' >&2; exit 2; }
here=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
root=$(cd -- "$here/../.." && pwd)
key=(bash "$here/pq65-key.sh")
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
# Only package public replay inputs. All network clients read from this release.
mkdir -p "$work/public/pq01/kyun" "$work/public/matches" "$work/public/engine"
cp -R -- "$root/pq01/host" "$work/public/pq01/host"
cp -- "$root/pq01/kyun-archive.json" "$work/public/pq01/"
cp -- "$here/publisher.json" "$here"/*.mjs "$work/public/pq01/kyun/"
cp -R -- "$root/matches/first" "$root/matches/ops" "$work/public/matches/"
cp -- "$root/engine/batch-contest.mjs" "$work/public/engine/"
chmod -R a+rX -- "$work/public"
if (( EUID != 0 )) && command -v node >/dev/null && node --permission -e '
  const {createPublicKey} = require("node:crypto");
  const der = Buffer.concat([Buffer.from("308207b2300b0609608648016503040312038207a100","hex"),Buffer.alloc(1952)]);
  process.exit(createPublicKey({key:der,type:"spki",format:"der"}).asymmetricKeyType === "ml-dsa-65" ? 0 : 1);
' >/dev/null 2>&1; then
  client=(node --permission "--allow-fs-read=$work/public" "$work/public/pq01/kyun/pq65-client.mjs")
else
  command -v docker >/dev/null && docker info >/dev/null 2>&1 || { echo 'Use Docker or an unprivileged account with ML-DSA-capable Node 24.6+.' >&2; exit 1; }
  image=node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530
  client=(docker run --rm -i --read-only --user 1000:1000 --cap-drop ALL --security-opt no-new-privileges
    --pids-limit 64 --cpus 0.75 --memory 384m --mount "type=bind,src=$work/public,dst=/release,readonly"
    "$image" node /release/pq01/kyun/pq65-client.mjs)
fi
pub=$("${key[@]}" public)
state=$("${client[@]}" enrolled "$pub" </dev/null)
case "$state" in
  no)
    oldSig=$("${key[@]}" migration-ed)
    newSig=$("${key[@]}" migration-pq)
    "${client[@]}" migrate "$pub" "$oldSig" "$newSig" </dev/null
    ;;
  yes) ;;
  *) echo 'Cannot verify current enrollment.' >&2; exit 1 ;;
esac
"${client[@]}" list "$pub" </dev/null >"$work/jobs"
count=0
while IFS= read -r row || [[ -n "$row" ]]; do
  [[ -n "$row" ]] || continue
  [[ $row =~ ^(A-01|B-01|PQ-01|ARCHIVE-01)\ ([0-9a-f]{64})$ ]] || { echo 'Unknown problem or malformed receipt identifier.' >&2; exit 1; }
  problem=${BASH_REMATCH[1]}
  hash=${BASH_REMATCH[2]}
  confirmed=$("${client[@]}" prepare "$pub" "$problem" "$hash" </dev/null)
  [[ $confirmed == "$hash" ]] || { echo 'Local replay did not confirm this receipt.' >&2; exit 1; }
  signature=$("${key[@]}" receipt "$problem" "$hash")
  "${client[@]}" attest "$pub" "$problem" "$hash" "$signature" </dev/null
  count=$((count+1))
done <"$work/jobs"
printf 'Verified ML-DSA-65 acknowledgements for %s receipts in this run.\n' "$count"
