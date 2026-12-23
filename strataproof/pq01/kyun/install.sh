#!/usr/bin/env bash
# A replay with no publication, or a typed ML-DSA-65 migration and attestation.
set -euo pipefail
umask 077
kit=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
mode=${1:-replay}
[[ $# -le 1 ]] || { echo 'One mode argument is supported.' >&2; exit 2; }
case "$mode" in
  identify) exec bash "$kit/kyun/pq65-key.sh" public ;;
  attest-isolated|enroll|attest|ml-dsa-65) exec bash "$kit/kyun/pq65.sh" ;;
  replay) ;;
  *) echo 'Use replay, identify or ml-dsa-65.' >&2; exit 2 ;;
esac
if command -v docker >/dev/null && docker info >/dev/null 2>&1; then
  image=node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530
  exec docker run --rm -i --read-only --user 1000:1000 --cap-drop ALL --security-opt no-new-privileges --pids-limit 64 \
    --cpus 0.75 --memory 384m --mount "type=bind,src=$kit,dst=/release/pq01,readonly" "$image" node /release/pq01/kyun/cli.mjs replay </dev/null
fi
if (( EUID == 0 )); then
  echo 'Use an unprivileged Node 24 account or Docker for a public-only replay.' >&2
  exit 1
fi
exec node --permission "--allow-fs-read=$kit" "$kit/kyun/cli.mjs" replay </dev/null
