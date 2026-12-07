#!/usr/bin/env bash
set -euo pipefail
umask 077

usage() { echo "Usage as VM root: bash deploy/install.sh RELEASE.tar.gz EXPECTED_SHA256 (optional enrollment ticket on stdin)" >&2; exit 2; }
die() { echo "$*" >&2; exit 1; }
[[ $# == 2 && $2 =~ ^[a-f0-9]{64}$ ]] || usage
(( EUID == 0 )) || die 'Run this installer in the Kyun root shell.'
archive=$(realpath -- "$1"); sha=$2
[[ $(sha256sum -- "$archive" | cut -d' ' -f1) == "$sha" ]] || die 'Release checksum mismatch.'
root=${STRATAPROOF_HOME:-/opt/strataproof}
[[ "$root" =~ ^/[a-zA-Z0-9_.-]+(/[a-zA-Z0-9_.-]+)*$ ]] || die 'Use an absolute installation directory without spaces.'
origin=${STRATAPROOF_SITE:-https://strataproof.z3c4.chatgpt.site}
[[ "$origin" =~ ^https://[A-Za-z0-9.-]+(:[0-9]+)?/?$ ]] || die 'Relay origin must be an HTTPS origin.'
port=${STRATAPROOF_PORT:-8765}
[[ "$port" =~ ^[1-9][0-9]{0,4}$ ]] && ((port<65536)) || die 'Invalid loopback port.'
command -v flock >/dev/null
docker compose version >/dev/null
docker info >/dev/null
install -d -m 0755 "$root" "$root/releases"
install -d -m 0700 "$root/private"
exec 9>"$root/install.lock"
flock -w 15 9 || die 'Another StrataProof installation is running.'
ticket="$root/private/enrollment"
# A repeated install reuses the original ticket and persistent publisher identity.
if [[ ! -t 0 ]]; then
  offered=
  IFS= read -r offered || true
  if [[ -n "$offered" ]]; then
    [[ "$offered" =~ ^[a-f0-9]{64}$ ]] || die 'Invalid enrollment ticket format.'
    if [[ -f "$ticket" ]]; then
      [[ $(<"$ticket") == "$offered" ]] || die 'A different ticket is already installed. The publisher was left intact.'
    else
      private_tmp=$(mktemp "$root/private/.enroll.XXXXXX")
      printf '%s\n' "$offered" > "$private_tmp"
      chown 1000:1000 "$private_tmp"; chmod 0400 "$private_tmp"
      mv -T -- "$private_tmp" "$ticket"
    fi
  fi
  unset offered
fi
stage=
clean() { if [[ -n "$stage" && -d "$stage" ]]; then rm -rf -- "$stage"; fi; }
trap clean EXIT
release="$root/releases/$sha"
if [[ ! -d "$release" ]]; then
  stage=$(mktemp -d "$root/releases/.incoming.XXXXXX")
  (umask 022; tar --extract --gzip --file "$archive" --directory "$stage" --no-same-owner --no-same-permissions)
  chmod 0755 "$stage"
  for item in engine/runner.mjs engine/seed.cjs deploy/compose.yaml deploy/relay.compose.yaml deploy/watch.sh relay/sender.mjs seed/journal.json; do
    [[ -f "$stage/$item" ]] || die "Archive is missing $item."
  done
  mv -- "$stage" "$release"
  stage=
fi
cd "$release"
export STRATAPROOF_IMAGE="strataproof-kyun:$sha" STRATAPROOF_PORT="$port"
export STRATAPROOF_SITE="$origin" STRATAPROOF_TICKET_PATH="$ticket"
compose=(docker compose --project-name strataproof -f deploy/compose.yaml)
if [[ -s "$ticket" ]]; then compose+=(-f deploy/relay.compose.yaml); fi
"${compose[@]}" config --quiet
"${compose[@]}" build fleet
# Fresh tmpfs holds a one-round rehearsal. Existing state is inspected read-only.
docker run --rm --user 1000:1000 --read-only --network none --cap-drop ALL \
  --security-opt no-new-privileges --memory 384m --cpus 0.75 --pids-limit 64 \
  --tmpfs /tmp:rw,nosuid,nodev,size=64m --mount type=volume,src=strataproof_ledger_v1,dst=/previous,readonly \
  "$STRATAPROOF_IMAGE" sh -ec '
    node deploy/runtime.mjs
    node engine/runner.mjs run --rounds 1 --state /tmp/state --public /tmp/public
    node -e '\''const fs=require("node:fs");const j=p=>JSON.parse(fs.readFileSync(p));const engine=j("/tmp/public/results.json").engine;require("node:assert/strict").equal(j("seed/journal.json").engine,engine);if(fs.existsSync("/previous/journal.json"))require("node:assert/strict").equal(j("/previous/journal.json").engine,engine,"This release belongs to a different persisted campaign revision")'\''
  '
{
  printf 'STRATAPROOF_IMAGE=%s\nSTRATAPROOF_PORT=%s\nSTRATAPROOF_SITE=%s\nSTRATAPROOF_TICKET_PATH=%s\n' "$STRATAPROOF_IMAGE" "$port" "$origin" "$ticket"
  printf 'COMPOSE_PROJECT_NAME=strataproof\nCOMPOSE_FILE=compose.yaml'
  if [[ -s "$ticket" ]]; then printf ':relay.compose.yaml'; fi
  printf '\n'
} > deploy/.env
previous=$(readlink -f -- "$root/current" || true)
if ! "${compose[@]}" up --detach --no-build; then
  if [[ -d "$previous/deploy" && "$previous" != "$release" ]]; then
    (unset STRATAPROOF_IMAGE STRATAPROOF_PORT STRATAPROOF_SITE STRATAPROOF_TICKET_PATH; cd "$previous/deploy"; docker compose up -d --no-build)
  fi
  die 'Compose could not start the StrataProof release. Its persistent volumes were retained.'
fi
ln -s "$release" "$root/.current.$$"
mv -Tf -- "$root/.current.$$" "$root/current"
for ((i=0; i<60; i++)); do
  if curl -fsS --max-time 2 "http://127.0.0.1:$port/results.json" -o /dev/null 2>/dev/null; then
    echo "StrataProof is serving the public ledger on 127.0.0.1:$port."
    if [[ -s "$ticket" ]]; then echo 'Outbound relay service started. Inspect its logs for accepted publications.'; fi
    exit 0
  fi
  sleep 1
done
die "No public ledger was observed within 60 seconds. Inspect: cd $root/current/deploy && docker compose logs --tail 50"
