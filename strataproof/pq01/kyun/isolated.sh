#!/usr/bin/env bash
# Replay with a public-only package. Only host OpenSSL ever opens the dedicated private key.
set -euo pipefail
umask 077
kit=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
key=${XDG_STATE_HOME:-"$HOME/.local/state"}/strataproof-pq01-isolated/publisher.pk8
[[ -f "$key" ]] || { echo 'Run identify first and pin the public SPKI.' >&2; exit 1; }
public=$(sh "$kit/kyun/identify.sh")
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
if (( EUID != 0 )) && command -v node >/dev/null && node -e 'if(+process.versions.node.split(".")[0]<24)process.exit(1)'; then
  run=(node "$kit/kyun/isolated.mjs")
else
  command -v docker >/dev/null && docker info >/dev/null || { echo 'Use Docker or an unprivileged account with Node 24+.' >&2; exit 1; }
  # A root extraction can make the public package unreadable by UID 1000. Stage
  # just the public modules with suitable permissions, without mounting private state.
  mkdir -p -- "$work/public/kyun"
  cp -R -- "$kit/host" "$work/public/host"
  cp -- "$kit/kyun/isolated.mjs" "$kit/kyun/reproduce.mjs" "$work/public/kyun/"
  chmod -R a+rX -- "$work/public"
  image=node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530
  run=(docker run --rm -i --read-only --user 1000:1000 --cap-drop ALL --security-opt no-new-privileges
    --pids-limit 64 --cpus 0.75 --memory 384m --mount "type=bind,src=$work/public,dst=/release/pq01,readonly"
    "$image" node /release/pq01/kyun/isolated.mjs)
fi
"${run[@]}" prepare "$public" </dev/null >"$work/message"
message=$(<"$work/message")
pattern='^\["strata\.pq01\.kyun-replay/1","https://strataproof\.z3c4\.chatgpt\.site","[a-f0-9]{64}","regenerated-and-verified"\]$'
[[ $message =~ $pattern ]] || { echo 'Unrecognized signing request.' >&2; exit 1; }
printf '%s' "$message" > "$work/message"
openssl pkeyutl -sign -rawin -keyform DER -inkey "$key" -in "$work/message" -out "$work/signature"
signature=$(openssl base64 -A -in "$work/signature")
printf '%s\n%s\n' "$message" "$signature" | "${run[@]}" submit "$public"
