# PQ-01 recurring issuance

This test measures issuance on an already-deployed press. One setup transaction creates a sixteen-impression research edition with zero impressions issued. A later transaction verifies one ML-DSA-65 signature and opens a Merkle root for impressions #1–#8. Eight separate claim transactions each present a proof for one numbered impression. The deployed press uses the same runtime bytecode as the initial two-impression experiment.

## Robinhood testnet measurements

[Recorded gas and transaction hashes](./robinhood-comparison.json)

## What the comparison measures

The recurring numerator includes the receipt gas from the opening and all eight claims. Dividing by eight counts each issued impression once. The press deployment is shown separately. The Captionist v2 reference is a single signed call to its existing registry that issued five prints. Its 17,945,918 gas gives 3,589,183.6 gas per print. Its prior deployments and edition setup are outside that figure. [Captionist transaction and log evidence](/proof/pq-01/recurring/captionist-five.json)

Captionist settled five outputs atomically and recorded its branch history for each print. PQ-01 commits to a root and lets callers claim each numbered impression during the signed window. Both workloads pay for a post-quantum authorization. The comparison describes these two workloads and their state changes.

## Reproduce the measurement

The kit contains the constructor, runtime, transaction runner, local rehearsal and read-only receipt checker. The checker reconstructs the root and signed message from public calldata, checks each Merkle proof and impression event, and reads the issued count and spent positions at the final claim block. It also checks the five Captionist events against their committed output IDs. [Download the replay kit](/downloads/strata-pq01-recurring.tar.gz) · [Two-impression deployment and gas attribution](/proof/pq-01/press)

From the extracted kit directory, run the commands below to check the ten published hashes against Robinhood testnet. The checker uses read-only RPC calls and needs no wallet.

```sh
npm ci --prefix pq01/press --ignore-scripts
npm ci --prefix pq01/recurring --ignore-scripts
node pq01/recurring/verify/check.mjs
```
