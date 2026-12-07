# Run PQ-01 on the Kyun machine

This worker downloads the hosted PQ-01 scoring receipt, runs both frozen solvers locally, regenerates the exact signatures, and verifies the actions, paths, scores and negative controls. It can publish a signed assertion that it reproduced that exact receipt. The public signature identifies the publisher that holds the owner-enrolled Ed25519 key. Attribution to Kyun relies on the owner keeping that key on the intended machine. Ed25519 identifies the operator. The actions inside the receipt use ML-DSA-65.

## Isolated enrollment on Kyun

In Windows PowerShell, first connect to Kyun with SSH. A prompt beginning with `PS C:\` is Windows. Run the commands at the Linux `user@host:~$` or `root@host:~#` prompt.

After downloading the kit below, from the Kyun shell, run the following once. It creates a dedicated Ed25519 key in `strataproof-pq01-isolated` under the current user's state directory and prints the public key. Subsequent calls reuse it.

```bash
bash pq01/kyun/install.sh identify
```

Read the [offline identification script](https://strataproof.z3c4.chatgpt.site/pq01/kyun/identify.sh) before running it. Send the single public `MCow…` line to the release owner. The owner pins that public SPKI in the PQ-01 release and publishes it. Once the [isolated status](https://strataproof.z3c4.chatgpt.site/api/proof/pq01/kyun/isolated) shows its enrolled fingerprint and a completed match, run this from the same account.

```bash
bash pq01/kyun/install.sh attest-isolated
```

The worker reproduces both entries and verifies their signatures. Host OpenSSL signs a fixed statement identifying the public receipt and the Strata origin. The runner submits the public signature and verifies its readback. This mode needs no ticket. Its private key stays on the host even when Docker runs the solver as UID 1000. It uses only a temporary read-only mount of the public code and leaves the old publisher volume, wallet, databases, and Compose services untouched. The [key setup script](https://strataproof.z3c4.chatgpt.site/pq01/kyun/identify.sh) runs offline.

## Obtain and review the worker

On the intended VM, download the release into a fresh directory, verify its digest against the reviewed release, then unpack it. The release includes the verifier and its dependencies. Prefer an unprivileged account with Node 24+. On the existing Kyun Docker setup, the script uses a digest-pinned Node image, runs without root or capabilities, limits CPU and memory, and leaves the existing services running. It needs outbound HTTPS to Strata and may need to fetch the pinned image from the registry on first use.

```bash
mkdir -p ~/strata-pq01 && cd ~/strata-pq01
curl -fsSLO https://strataproof.z3c4.chatgpt.site/downloads/strata-pq01-kyun.tar.gz
curl -fsSLO https://strataproof.z3c4.chatgpt.site/downloads/strata-pq01-kyun.sha256
sha256sum -c strata-pq01-kyun.sha256 &&
  tar --no-same-owner --no-same-permissions -xzf strata-pq01-kyun.tar.gz &&
  bash pq01/kyun/install.sh replay
```

The `replay` mode requires no enrollment or wallet. It emits a local verdict. To replay entirely offline after downloading a receipt, use `node pq01/host/replay.mjs receipt.json RECEIPT_SHA256`, with the digest pinned from the hosted ledger.

## Legacy ticket-based publisher

Run the following **on the intended Kyun machine**. Supply the existing private owner enrollment ticket at the hidden prompt. The worker first replays the receipt. It enrolls the local public key only when the relay is unclaimed, signs the receipt commitment, then fetches and checks its public acknowledgement. The server records one signed result per hosted receipt and rejects conflicting results. A retry reuses the same key.

```bash
bash pq01/kyun/install.sh enroll
```

For an existing enrollment with its key available, use `bash pq01/kyun/install.sh attest`. With Docker the existing `strataproof_publisher_v1` volume takes precedence. Without that volume, the protected identity lives in `~/.local/state/strataproof-pq01/publisher.pk8` or in the configured `STRATA_KYUN_STATE` directory. When running Node directly, `STRATA_KYUN_KEY` can identify an existing key file. Keep a private backup. A missing key for an enrolled identity requires owner recovery. A fresh PQ-01 enrollment uses the same single-publisher slot as the historical fleet. Keep using the same identity for both.

The [historical enrollment](https://strataproof.z3c4.chatgpt.site/api/proof/pq01/kyun/legacy) uses its own key and receipt. View the [preferred enrollment and replay status](https://strataproof.z3c4.chatgpt.site/api/proof/pq01/kyun). Only a signed and accepted attestation records an operator replay. Hosting and Kyun can share an owner, so this replay supplies a second venue. Independent operation for A-01 requires a separate operator.

The [original campaign installer](https://strataproof.z3c4.chatgpt.site/deploy/install.sh) deploys a separate press-rights fleet and needs root. The [PQ-01 runner](https://strataproof.z3c4.chatgpt.site/pq01/kyun/install.sh) executes one bounded match replay and exits.
