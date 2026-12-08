#!/usr/bin/env bash
# Local signer: callers provide typed identifiers. The private key signs only the
# fixed transcript selected below. No endpoint, free text or message is accepted.
set -euo pipefail
umask 077
export LC_ALL=C
die() { printf '%s\n' "$1" >&2; exit 1; }
case "${1:-}" in
  public|migration-ed|migration-pq) [[ $# == 1 ]] || die 'Unexpected signer arguments.' ;;
  receipt)
    [[ $# == 3 && $3 =~ ^[a-f0-9]{64}$ ]] || die 'Expected a problem and a 32-byte lowercase digest.'
    case "$2" in
      PQ-01) verb=regenerated-and-verified ;;
      B-01) verb=schedule-replayed ;;
      A-01) verb=packet-checks-replayed ;;
      ARCHIVE-01) verb=archive-bytes-verified ;;
      *) die 'Unknown problem. A new signing rule is required.' ;;
    esac ;;
  *) die 'Use public, migration-ed, migration-pq, or receipt PROBLEM DIGEST.' ;;
esac
base=${XDG_STATE_HOME:-"$HOME/.local/state"}
dir=$base/strataproof-kyun-ml-dsa-65
key=$dir/publisher.pk8
oldDir=$base/strataproof-pq01-isolated
oldKey=$oldDir/publisher.pk8
checkDir() { [[ -d "$1" && ! -L "$1" && -O "$1" && $(stat -c %a -- "$1") == 700 ]] || die 'Invalid signer directory ownership or permissions.'; }
checkFile() { [[ -f "$1" && ! -L "$1" && -O "$1" && $(stat -c %a -- "$1") == 600 ]] || die 'Invalid signer key ownership or permissions.'; }
mkdir -p -m 700 -- "$dir"
checkDir "$dir"
# Staging shares the destination filesystem, so even simultaneous first runs can
# atomically install only one key. Temporary output and requests are owner-only.
work=$(mktemp -d -- "$dir/.sign.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
if openssl list -signature-algorithms 2>/dev/null | grep -iF 'ML-DSA-65' >/dev/null; then
  backend=native
else
  backend=container
  command -v docker >/dev/null && docker info >/dev/null 2>&1 || die 'ML-DSA-65 requires OpenSSL 3.5+ or Docker with the pinned Node image.'
  image=node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530
  # Only stdin enters this ephemeral signer. It has no network, host mounts,
  # writable root filesystem, daemon log or wallet access.
  sandbox=(docker run --rm -i --network none --log-driver none --read-only --user 1000:1000 --cap-drop ALL
    --security-opt no-new-privileges --pids-limit 32 --cpus 0.75 --memory 192m "$image" node -e)
fi
if [[ ! -e "$key" && ! -L "$key" && $1 == public ]]; then
  if [[ $backend == native ]]; then
    openssl genpkey -algorithm ML-DSA-65 -outform DER -out "$work/new"
  else
    "${sandbox[@]}" 'const {generateKeyPairSync}=require("node:crypto");process.stdout.write(generateKeyPairSync("ml-dsa-65").privateKey.export({type:"pkcs8",format:"der"}));' </dev/null >"$work/new"
  fi
  [[ -s "$work/new" ]] || die 'Key generation produced no data.'
  ln -- "$work/new" "$key" 2>/dev/null || [[ -f "$key" ]]
fi
checkFile "$key"
if [[ $backend == native ]]; then
  openssl pkey -inform DER -in "$key" -pubout -outform DER >"$work/public"
else
  "${sandbox[@]}" 'const fs=require("node:fs"),c=require("node:crypto");const k=c.createPrivateKey({key:fs.readFileSync(0),format:"der",type:"pkcs8"});if(k.asymmetricKeyType!=="ml-dsa-65")throw Error("Expected ML-DSA-65");process.stdout.write(c.createPublicKey(k).export({type:"spki",format:"der"}));' <"$key" >"$work/public"
fi
prefix=$(od -An -tx1 -N22 "$work/public" | tr -d ' \n')
[[ $prefix == 308207b2300b0609608648016503040312038207a100 && $(wc -c <"$work/public") == 1974 ]] || die 'Expected canonical ML-DSA-65 SubjectPublicKeyInfo.'
if [[ $1 == public ]]; then
  openssl base64 -A -in "$work/public"
  printf '\n'
  exit 0
fi
read -r fp _ < <(sha256sum -- "$work/public")
origin=https://strataproof.z3c4.chatgpt.site
if [[ $1 == receipt ]]; then
  printf '["strata.kyun.receipt/2","%s","strata-studio","kyun","ML-DSA-65","%s","%s","%s","%s"]' \
    "$origin" "$fp" "$2" "$verb" "$3" >"$work/message"
else
  checkDir "$oldDir"
  checkFile "$oldKey"
  openssl pkey -inform DER -in "$oldKey" -pubout -outform DER >"$work/oldpublic"
  oldPrefix=$(od -An -tx1 -N12 "$work/oldpublic" | tr -d ' \n')
  [[ $oldPrefix == 302a300506032b6570032100 && $(wc -c <"$work/oldpublic") == 44 ]] || die 'Expected Ed25519 predecessor.'
  read -r prev _ < <(sha256sum -- "$work/oldpublic")
  printf '["strata.kyun.rotate/2","%s","strata-studio","kyun","Ed25519","%s","ML-DSA-65","%s"]' \
    "$origin" "$prev" "$fp" >"$work/message"
fi
if [[ $1 == migration-ed ]]; then
  openssl pkeyutl -sign -rawin -inkey "$oldKey" -keyform DER -in "$work/message" -out "$work/signature"
  [[ $(wc -c <"$work/signature") == 64 ]] || die 'Invalid predecessor signature size.'
else
  if [[ $backend == native ]]; then
    openssl pkeyutl -sign -rawin -inkey "$key" -keyform DER -in "$work/message" -out "$work/signature"
  else
    "${sandbox[@]}" 'const c=require("node:crypto"),fs=require("node:fs");const k=c.createPrivateKey({key:fs.readFileSync(0),format:"der",type:"pkcs8"});if(k.asymmetricKeyType!=="ml-dsa-65")throw Error("Expected ML-DSA-65");process.stdout.write(c.sign(null,Buffer.from(process.argv[1],"ascii"),k));' "$(<"$work/message")" <"$key" >"$work/signature"
  fi
  [[ $(wc -c <"$work/signature") == 3309 ]] || die 'Invalid ML-DSA-65 signature size.'
fi
openssl base64 -A -in "$work/signature"
printf '\n'
