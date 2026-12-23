# Kyun, the studio's second machine

The Strata studio operates the hosted scorer and the Kyun replay machine. An accepted Kyun signature identifies a second machine under the same operator. A replay by a separately controlled operator remains a separate event.

Kyun publishes ML-DSA-65 attestations using the pure FIPS 204 scheme with an empty context. The [live machine record](https://strataproof.z3c4.chatgpt.site/api/proof/pq01/kyun/ml-dsa-65) gives the enrolled fingerprint, the migration evidence, the receipt inventory and the public attestations that have arrived. An empty enrollment or missing attestation link means the corresponding step is pending.

## Run from the Kyun Linux shell

Use the same Linux account that created the dedicated Ed25519 publisher. Check the release digest supplied with your reviewed release, download to a fresh temporary directory, and run the packaged worker. The following command uses the checksum from the release site. If you have an independently supplied digest, compare it before running the archive.

```bash
( set -eu; umask 077; dir=$(mktemp -d); trap 'rm -rf -- "$dir"' EXIT; cd "$dir"; url=https://strataproof.z3c4.chatgpt.site/downloads/strata-pq01-kyun; curl -fsSLo kit.tar.gz "$url.tar.gz"; curl -fsSLo release.sha256 "$url.sha256"; read -r digest name <release.sha256; test "$name" = strata-pq01-kyun.tar.gz; printf '%s  kit.tar.gz\n' "$digest" | sha256sum -c -; tar --no-same-owner --no-same-permissions -xzf kit.tar.gz; bash pq01/kyun/pq65.sh )
```

The worker generates an ML-DSA-65 private key under the current user's state directory in `strataproof-kyun-ml-dsa-65/publisher.pk8`. Keep a private backup. It reads the existing Ed25519 key at `strataproof-pq01-isolated/publisher.pk8` for the initial migration. Both keys sign a fixed statement binding the Strata origin, operator, machine and two public-key fingerprints. The hosted verifier accepts the first valid binding from the pinned predecessor, and checks possession of the ML-DSA-65 successor. The classical predecessor continues to be part of the migration's historical trust.

The signer uses OpenSSL with ML-DSA-65 support or the digest-pinned offline container included in the runner configuration. The public network client runs on Node 24+ or in a separate, unprivileged container. Docker may need to fetch its pinned image on the first run. The network client has access to public release inputs. Neither signer key is mounted in that client. The worker exits after completing the current inventory. Running it again verifies earlier public signatures and processes new receipts.

## What each signature means

| Problem | Checks performed on Kyun before signing |
| --- | --- |
| PQ-01 | Regenerate both frozen strategies, their ML-DSA-65 batch signatures and the published scores from the receipt. |
| B-01 | Regenerate the press schedule, its optimum and each measured entrant from the pinned solver. |
| A-01 | Decode all nine packets, compare the original RGB pixels and dimensions, and recompute entry byte counts and the winner. |
| ARCHIVE-01 | Download an individual archive file and compare its exact bytes with the release's pinned SHA-256. This records a later examination of existing evidence. |

Every signed statement fixes its origin, operator, machine, algorithm, enrolled key, problem ID, operation and receipt digest. The signing program and worker construct the same bytes independently. An additional round type requires a new registered message pattern and an executable local check. Missing rules, unknown digests and caller-supplied messages are rejected. An attestation records a research check. The key has no authority over editions, transfers, releases or rewards.

Historical Ed25519 evidence remains accessible through the [dedicated machine record](https://strataproof.z3c4.chatgpt.site/api/proof/pq01/kyun/isolated) and the [older ticket-based record](https://strataproof.z3c4.chatgpt.site/api/proof/pq01/kyun/legacy). These read-only records retain their original messages, keys, signatures and dates. For the new receipt, verify both migration signatures, reconstruct the problem-specific message, verify its ML-DSA-65 signature, and follow its source link to replay or inspect the evidence.
