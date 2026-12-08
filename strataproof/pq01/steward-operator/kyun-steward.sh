#!/bin/sh
# Offline operator for the first Strata PQ-01 testnet press adoption.
# Reading this file or invoking it with no arguments does not create a key.
set -eu
umask 077
export LC_ALL=C

archive_hash=3b92d1cd6070aff458fab7dbc4381349b3a69c7094c87d0ed7acdaab7b270fc0
manifest_hash=20577726fbcf0196bf68326435fcf029712bc748d15ebfe4f23419903ec21bc9
statement_hash=6b54aa9690be77c5893710500c49f9cc86bad22618abc11a5a2a526f953cf7b7

die() { printf '%s\n' "$*" >&2; exit 1; }
usage() {
  printf '%s\n' 'Use this script at your Kyun Linux shell.' \
    '  preflight               check local tools without touching the filesystem' \
    '  review KIT.tar.gz       pin and inspect the unsigned release' \
    '  keygen                  create or reuse your encrypted ML-DSA-65 key' \
    '  checkpoint              write the public checkpoint for designation' \
    '  sign TRUSTED_SHA256     sign after independent public designation' \
    '  verify TRUSTED_SHA256   verify the existing public signature'
}
case "${1:-}" in
  preflight)
    [ "$#" -eq 1 ] || { usage; exit 2; }
    for command in openssl node python3 tar sha256sum mktemp stat ln cmp; do
      command -v "$command" >/dev/null || die "Missing tool: $command"
    done
    openssl version
    openssl list -signature-algorithms | grep -qi 'ML-DSA-65' || die 'Use OpenSSL 3.5 or later with ML-DSA-65.'
    node - <<'JS'
const crypto = require('node:crypto');
const versions = process.versions;
console.log('Node', versions.node, 'OpenSSL', versions.openssl);
const [nodeMajor] = versions.node.split('.').map(Number);
const [opensslMajor, opensslMinor] = versions.openssl.split('.').map(Number);
if (nodeMajor < 24 || opensslMajor < 3 || (opensslMajor === 3 && opensslMinor < 5)) {
  throw Error('Use Node 24 or later linked to OpenSSL 3.5 or later.');
}
// A public-only probe checks the algorithm is recognized by this Node build.
const header = Buffer.from('308207b2300b0609608648016503040312038207a100', 'hex');
const der = Buffer.concat([header, Buffer.alloc(1952)]);
if (crypto.createPublicKey({key:der, format:'der', type:'spki'}).asymmetricKeyType !== 'ml-dsa-65') {
  throw Error('This Node build does not recognize ML-DSA-65.');
}
JS
    python3 -I -c 'import sys; print("Python", sys.version.split()[0]); sys.exit(sys.version_info < (3,9))' ||
      die 'Use Python 3.9 or later.'
    exit 0
    ;;
  review|sign|verify) [ "$#" -eq 2 ] || { usage; exit 2; } ;;
  keygen|checkpoint) [ "$#" -eq 1 ] || { usage; exit 2; } ;;
  ''|help|--help|-h) usage; exit 0 ;;
  *) usage; exit 2 ;;
esac

state=${STRATA_STEWARD_DIR:-"$HOME/.strata-steward-pq01"}
case "$state" in /*) ;; *) die 'Use an absolute steward directory in your own account.' ;; esac
private_dir() {
  if [ ! -d "$1" ]; then mkdir -m 700 -- "$1" || die "Could not create $1"; fi
  [ ! -L "$1" ] && [ "$(stat -c '%u:%a' -- "$1")" = "$(id -u):700" ] ||
    die "Expected an owner-only directory owned by your account: $1"
}
private_dir "$state"
public="$state/public"
private_dir "$public"
key="$state/steward-key.encrypted.pem"
pub="$public/steward-public.pem"
checkpoint="$public/checkpoint.json"
sig="$public/adoption.sig"
tmp=$(mktemp -d -- "$state/.work.XXXXXXXX")
trap 'rm -rf -- "$tmp"' 0
trap 'exit 1' HUP INT TERM

# All digests here hash file bytes directly. New files are installed atomically,
# without replacing an existing file or following an existing symlink.
sha() { sha256sum < "$1" | cut -d ' ' -f 1; }
put_once() {
  if ln -T -- "$1" "$2" 2>/dev/null; then return; fi
  [ -f "$2" ] && [ ! -L "$2" ] && cmp -s -- "$1" "$2" ||
    die "Existing file differs or cannot be created: $2"
}
review_packet() {
  [ -f "$1" ] || die 'Run review with the downloaded adoption kit first.'
  cp -- "$1" "$tmp/packet.tar.gz"
  [ "$(sha "$tmp/packet.tar.gz")" = "$archive_hash" ] || die 'Wrong kit digest.'
  mkdir "$tmp/kit"
  tar --no-same-owner --no-same-permissions -xzf "$tmp/packet.tar.gz" -C "$tmp/kit"
  rel="$tmp/kit/pq01/adoption/release"
  [ "$(sha "$rel/candidate.json")" = "$manifest_hash" ] || die 'Wrong manifest.'
  [ "$(sha "$rel/statement.txt")" = "$statement_hash" ] || die 'Wrong statement.'
  node "$rel/steward.mjs" check
  python3 -I "$rel/crosscheck.py"
}
make_checkpoint() {
  [ -f "$pub" ] && [ ! -L "$pub" ] || die 'Run keygen to export your public key.'
  openssl pkey -pubin -in "$pub" -outform DER -out "$tmp/public.der"
  # Only canonical ML-DSA-65 SPKI is usable by this fixed-format checkpoint.
  python3 -I - "$tmp/public.der" <<'PY'
import sys
from pathlib import Path
der = Path(sys.argv[1]).read_bytes()
if len(der) != 1974 or not der.startswith(bytes.fromhex('308207b2300b0609608648016503040312038207a100')):
    raise SystemExit('Expected an ML-DSA-65 public key.')
PY
  key_hash=$(sha "$tmp/public.der")
  cat > "$tmp/checkpoint.json" <<JSON
{
  "schema": "strata.steward-checkpoint/1",
  "releaseId": "strata/pq-01/testnet-press/adoption/1",
  "chainId": 46630,
  "role": "protocol-steward",
  "suite": "ML-DSA-65",
  "previousAdoption": null,
  "statementSha256": "$statement_hash",
  "stewardSpkiSha256": "$key_hash"
}
JSON
}
verify_signature() {
  node "$rel/steward.mjs" verify "$checkpoint" "$pin" "$pub" "$1"
  python3 -I "$rel/crosscheck.py" --verify "$checkpoint" "$pin" "$pub" "$1"
}

case "$1" in
  review)
    review_packet "$2"
    put_once "$tmp/packet.tar.gz" "$state/packet.tar.gz"
    cat "$rel/statement.txt"
    ;;
  keygen)
    [ -t 0 ] || die 'Run keygen in your own interactive Kyun terminal.'
    review_packet "$state/packet.tar.gz"
    if [ ! -e "$key" ] && [ ! -L "$key" ]; then
      [ ! -e "$pub" ] && [ ! -e "$checkpoint" ] && [ ! -e "$sig" ] ||
        die 'Existing public identity found. Restore its encrypted private-key backup.'
      # OpenSSL asks for your passphrase at the terminal and writes encrypted PKCS#8.
      openssl genpkey -algorithm ML-DSA-65 -aes-256-cbc -out "$tmp/new-key.pem"
      ln -T -- "$tmp/new-key.pem" "$key" || die 'A key already exists; rerun keygen to reuse it.'
    fi
    [ -f "$key" ] && [ ! -L "$key" ] && [ "$(stat -c '%u:%a' -- "$key")" = "$(id -u):600" ] ||
      die 'Expected an owner-only private key.'
    [ "$(head -n 1 -- "$key")" = '-----BEGIN ENCRYPTED PRIVATE KEY-----' ] || die 'Expected encrypted PKCS#8.'
    openssl pkey -in "$key" -pubout -out "$tmp/public.pem"
    put_once "$tmp/public.pem" "$pub"
    make_checkpoint
    printf 'Public key SHA-256 (DER SPKI): %s\n' "$key_hash"
    ;;
  checkpoint)
    review_packet "$state/packet.tar.gz"
    make_checkpoint
    put_once "$tmp/checkpoint.json" "$checkpoint"
    printf 'Public checkpoint: %s\nPublic key: %s\n' "$checkpoint" "$pub"
    printf 'Key fingerprint: %s\nCheckpoint fingerprint: %s\n' "$key_hash" "$(sha "$checkpoint")"
    printf '%s\n' 'Publish the exact checkpoint bytes and identify this fingerprint through the project authority channel before signing.'
    ;;
  sign|verify)
    pin=$2
    [ "${#pin}" -eq 64 ] || die 'Supply the 64-character checkpoint digest from the authenticated designation.'
    case "$pin" in *[!a-f0-9]*) die 'Expected 64 lowercase hexadecimal characters.' ;; esac
    review_packet "$state/packet.tar.gz"
    make_checkpoint
    [ -f "$checkpoint" ] && [ ! -L "$checkpoint" ] && cmp -s "$tmp/checkpoint.json" "$checkpoint" ||
      die 'Checkpoint differs from the local release and public key.'
    [ "$(sha "$checkpoint")" = "$pin" ] || die 'Checkpoint does not match the trusted designation.'
    if [ "$1" = verify ] || [ -e "$sig" ] || [ -L "$sig" ]; then
      [ -f "$sig" ] && [ ! -L "$sig" ] || die 'Missing or invalid public signature file.'
      verify_signature "$sig"
    else
      [ -f "$key" ] && [ ! -L "$key" ] && [ "$(stat -c '%u:%a' -- "$key")" = "$(id -u):600" ] &&
        [ "$(head -n 1 -- "$key")" = '-----BEGIN ENCRYPTED PRIVATE KEY-----' ] || die 'Expected the original encrypted private key with mode 600.'
      [ -t 0 ] || die 'Run sign in your own interactive Kyun terminal.'
      cat "$rel/statement.txt"
      openssl pkeyutl -sign -rawin -inkey "$key" -in "$rel/statement.txt" -out "$tmp/adoption.sig"
      verify_signature "$tmp/adoption.sig"
      put_once "$tmp/adoption.sig" "$sig"
    fi
    printf 'Public adoption files: %s\n' "$public"
    ;;
esac
