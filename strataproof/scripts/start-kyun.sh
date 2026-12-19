#!/usr/bin/env bash
set -euo pipefail
umask 077
test "$(id -u)" = 0 || { echo 'Open the Kyun root terminal before starting.' >&2; exit 1; }
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
sha='__RELEASE_SHA256__'
curl --fail --silent --show-error --location --proto '=https' 'https://strataproof.z3c4.chatgpt.site/downloads/strataproof-fleet.tar.gz' -o "$work/fleet.tar.gz"
printf '%s  %s\n' "$sha" "$work/fleet.tar.gz" | sha256sum --check --status
tar -xzf "$work/fleet.tar.gz" -C "$work" deploy/install.sh
IFS= read -rsp 'Paste your private StrataProof enrollment ticket and press Enter: ' ticket </dev/tty
printf '\n' >/dev/tty
[[ "$ticket" =~ ^[a-f0-9]{64}$ ]] || { echo 'Expected the 64-character ticket from the private enrollment file.' >&2; exit 1; }
printf '%s\n' "$ticket" | bash "$work/deploy/install.sh" "$work/fleet.tar.gz" "$sha"
unset ticket
