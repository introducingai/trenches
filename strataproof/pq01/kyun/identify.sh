#!/bin/sh
# Isolated operator identity. stdout contains one public Ed25519 SPKI.
set -eu
umask 077
dir=${XDG_STATE_HOME:-"$HOME/.local/state"}/strataproof-pq01-isolated
mkdir -p -m 0700 -- "$dir"
[ ! -L "$dir" ] && [ "$(stat -c %u -- "$dir")" = "$(id -u)" ] && [ "$(stat -c %a -- "$dir")" = 700 ] || { echo 'Isolated state directory must be private and owned by this user.' >&2; exit 1; }
key=$dir/publisher.pk8
if [ ! -e "$key" ]; then
  temp=$(mktemp "$dir/.key.XXXXXXXX")
  trap 'rm -f -- "$temp"' EXIT
  openssl genpkey -algorithm ED25519 -outform DER -out "$temp"
  # Never replace a key, even when two invocations start together.
  ln -- "$temp" "$key" 2>/dev/null || [ -f "$key" ]
fi
[ -f "$key" ] && [ ! -L "$key" ] && [ "$(stat -c %u -- "$key")" = "$(id -u)" ] && [ "$(stat -c %a -- "$key")" = 600 ] || { echo 'Check isolated identity ownership and permissions.' >&2; exit 1; }
public=$(openssl pkey -inform DER -in "$key" -pubout -outform DER | openssl base64 -A)
case "$public" in MCowBQYDK2VwAyEA*) ;; *) echo 'Expected an Ed25519 public key.' >&2; exit 1;; esac
[ "${#public}" -eq 60 ] || exit 1
printf '%s\n' "$public"
