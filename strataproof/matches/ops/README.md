# Hosted studio fleet

The first photography match measures held-out image encodings. This separate seven-run studio campaign exercises the Strata rights ledger on seven distinct, deterministic press commissions. Each run computes a greedy schedule and a shortest-path schedule. The checker replays every action against branch balances and calculates the minimum feasible calls by exhaustively evaluating predecessor subsets. It gives technical credit for a research calculation. The campaign has no token, funded pool, wallet signature, print issuance or EVM gas measurement.

The two strategies execute on one hosted machine. The checker uses a separate algorithm in that runtime. A contributor can fetch any receipt and repeat the original Node implementation elsewhere. Public attribution for independent operators requires evidence from another operator.

## Run and verify

Read [fleet status](https://strataproof.z3c4.chatgpt.site/api/proof/fleet) or the [fixed commissions](https://strataproof.z3c4.chatgpt.site/api/proof/fleet/rules.json). Anyone may request the server's due job by sending an empty POST to `/api/proof/fleet/run`. The request has no user-selected code, budgets, destination, inputs or transactions.

From the StrataProof repository directory use Node 24+.

```sh
node matches/ops/run-due.mjs --inspect
node matches/ops/run-due.mjs --run
node --test matches/ops/runtime.test.mjs
```

The first command reads the current board and replays the latest receipt. The second also starts the next eligible commission, then reads the committed receipt and checks it through the original solver and verifier. An external caller can perform the same three HTTP requests with any client. For an offline check of a saved receipt, use `node matches/ops/replay.mjs receipt.json RECEIPT_SHA256`. The optional last argument supplies the StrataProof project directory containing the pinned `engine/batch-contest.mjs`. The content hash authenticates the evidence bytes when checked against a trusted digest. The recording time is relay metadata outside that digest.

## Schedule and persistence

The first run opens on December 7, 2026. Each subsequent commission becomes eligible at 09:00 São Paulo time on the calendar day after its predecessor is recorded. The seven-run pilot spans at least seven calendar days. A linked scheduler or a person invokes the same due job; GET requests never start one. An absent wake-up leaves the next commission ready. A duplicate trigger reads the existing receipt. There is no polling requirement for viewers and no solver remains running between calls.

The worker stores the campaign and complete receipts in the existing R2 binding under a separate campaign key. An atomic compare-and-set grants a two-minute work lease and publishes a single completed update. A failed write leaves a short retryable lease. Concurrent requests can produce only one accepted result per commission. After seven successes the run endpoint stops offering work. A new campaign needs its own identifier and frozen rules.

## Kyun deployment review

The original Kyun installer checks a supplied archive SHA-256, requires an existing Docker installation and a root shell, locks changes, and rehearses against disposable data before bringing up its own Compose project. Compute runs unprivileged and offline with CPU and memory caps. The optional relay uses a separate outbound sender and a single enrolled publisher. Verify the pinned release and bootstrap through a trusted channel before root execution. An archive checksum delivered by the same compromised endpoint would not independently authorize the install.

The December 7 preflight found three seeded rounds and no enrolled publisher at the [Kyun relay status](https://strataproof.z3c4.chatgpt.site/api/relay/status). The deployed-container path and wallet/RPC access are unnecessary for the hosted studio campaign. The Kyun relay and the studio ledger have separate status endpoints. A Kyun installation still needs a verified operator session and its private enrollment ticket.
