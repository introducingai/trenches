#!/usr/bin/env bash
# Run one replay or owner-enrolled attestation; no daemon or wallet is installed.
set -euo pipefail
umask 077
mode=${1:-replay}
case "$mode" in
  identify) exec sh "$(dirname -- "${BASH_SOURCE[0]}")/identify.sh" ;;
  attest-isolated) exec bash "$(dirname -- "${BASH_SOURCE[0]}")/isolated.sh" ;;
  replay|enroll|attest) ;; *) echo 'Usage: bash pq01/kyun/install.sh [identify|attest-isolated|replay|enroll|attest]' >&2; exit 2;; esac
kit=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
state=${STRATA_KYUN_STATE:-${XDG_STATE_HOME:-"$HOME/.local/state"}/strataproof-pq01}
run=(node "$kit/kyun/cli.mjs" "$mode")
if command -v docker >/dev/null && docker info >/dev/null 2>&1; then
  image=node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530
  user=$(id -u):$(id -g)
  mounts=()
  if [[ "$mode" != replay ]]; then
    if docker volume inspect strataproof_publisher_v1 >/dev/null 2>&1; then
      user=1000:1000
      mounts+=(--mount type=volume,src=strataproof_publisher_v1,dst=/state)
    else
      if (( EUID == 0 )); then
        user=1000:1000
        if [[ ! -d "$state" ]]; then install -d -o 1000 -g 1000 -m 0700 -- "$state"; fi
      else
        mkdir -p -- "$state"
      fi
      mounts+=(--mount "type=bind,src=$(realpath -- "$state"),dst=/state")
    fi
  fi
  if [[ "$user" == 0:0 ]]; then user=1000:1000; fi
  run=(docker run --rm -i --read-only --user "$user" --cap-drop ALL --security-opt no-new-privileges --pids-limit 64
    --cpus 0.75 --memory 384m --env STRATA_KYUN_KEY=/state/publisher.pk8
    --mount "type=bind,src=$kit,dst=/release/pq01,readonly" "${mounts[@]}" "$image" node /release/pq01/kyun/cli.mjs "$mode")
elif (( EUID == 0 )); then
  echo 'Use an unprivileged Node 24 account, or make Docker available to use the isolated runner.' >&2
  exit 1
else
  node -e 'if(Number(process.versions.node.split(".")[0])<24)process.exit(1)' || { echo 'Node 24+ or Docker is required.' >&2; exit 1; }
  export STRATA_KYUN_KEY=${STRATA_KYUN_KEY:-$state/publisher.pk8}
fi
if [[ "$mode" == enroll ]]; then
  IFS= read -rsp 'Private StrataProof owner enrollment ticket (press Enter for an already-enrolled identity): ' ticket </dev/tty
  printf '\n' >/dev/tty
  printf '%s\n' "$ticket" | "${run[@]}"
  unset ticket
else
  "${run[@]}" </dev/null
fi
