# Robinhood paired artwork canary

This standalone test program issues a fixed free sample of the catalogue-v3 Trench #3132 and Gen 0 artwork-v2 Captionist #0744. Both ERC-721s use token ID 1. Each provides a pairArt() read with both design IDs, both artwork versions and SHA-256 hashes of the exact JSON metadata. Standard tokenURI(1) returns Base64 JSON with a self-contained SVG. The canonical Trench image is its plan. The public cabinet also shows a separately rendered sculpture preview.

The Resident's trench() and the Trench's resident() link the two token contracts. Minting seats the locked Resident in the Trench's ERC-6551 account and gives the Trench to the issuer in the same transaction. Transferring the Trench to another code-free account changes the controller of that account. The illustration for this study is distributed over multiple immutable data pages. These costs apply to this single full-media canary. Production storage for a collection should use the shared atlas and recipes.

## Use a browser wallet

Open [the Gen 0 rehearsal](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/gen0-canary/) in the browser with your funded Robinhood testnet wallet. Connect the issuing account and enter a different test wallet you control as the recipient. Preparing the rehearsal reads the chain and estimates the next fee. Each of the thirteen transactions has its own review button. After transfer, download the verified artwork and custody proof. If interrupted, reopen the page with the same issuing account and browser profile. The Resume panel can export a checkpoint for use in another browser.

To rebuild the static operator, install the locked dependencies under both `nft/` and `field/`, then run the following from the repository root.

```sh
node nft/rehearsal/testnet/build-wallet-page.mjs /tmp/trenches-gen0-wallet
```

The browser build includes its wallet library and verifies the packaged manifest before connecting. The canary regression suite runs with `npm run test:canary` in `nft/`.

## Run locally

From the extracted directory, use Node 22 or 24.

```sh
cd nft
npm ci --omit=optional --ignore-scripts
node rehearsal/testnet/run.mjs local
```

The local runner installs the canonical registry in a disposable Ganache chain. It verifies the SHA-256 of each recovered JSON, the design IDs, the renderer versions, the pair links, ERC-6551 binding, locked Resident, and controller after transfer. The included local-receipt.json records the completed rehearsal.

## Send the canary to Robinhood testnet

Supply TRENCH_TEST_SIGNER privately as a dedicated funded testnet wallet using the existing project secret settings. TRENCH_TEST_RECIPIENT must be a distinct test address you control. The runner uses the project's public testnet RPC by default, or TRENCHES_TESTNET_RPC_URL. Keep the checkpoint JSON and its adjacent .transactions directory together on the same local disk. The directory contains one signed transaction and one confirmed receipt per step. Broadcasting spends test ETH on one deployment, ten image data page uploads, one mint and one transfer. Reuse the same checkpoint and settings after interruption. The runner reconciles confirmed receipts, including the mint and transfer at their respective blocks. An unconfirmed signed step can resend only the same transaction bytes. Earlier checkpoints without a journal can recover mined transactions from issuer history when the RPC serves historical nonces and full blocks. A pending issuer nonce with no recorded intent pauses the runner until its outcome is visible. The directory holds signed authorizations for this canary. Keep it private. Code checks the chain ID and the canonical ERC-6551 registry runtime before sending.

```sh
node rehearsal/testnet/run.mjs broadcast ./gen0-testnet-checkpoint.json
```

Read from either NFT using just its address after minting.

```sh
node rehearsal/testnet/read.mjs "$TRENCH_NFT" trench
node rehearsal/testnet/read.mjs "$RESIDENT_NFT" resident
```

The fixed pair proves art recovery and transfer separately from the reservation and randomness rehearsal. The batch of 4,000 assignments is outside this fixture. To regenerate the two packaged metadata records from the matching released v2 Field sources, run `node rehearsal/testnet/prepare.mjs /path/to/field/web` from nft.
