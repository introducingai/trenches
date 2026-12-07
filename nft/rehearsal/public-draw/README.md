# Gen 0 public draw

The four-seat Robinhood testnet prototype pairs four Trench editions with four Residents. Each seat receives one design from each cabinet, and each design appears once. The issuer registers the released artwork on chain before reservations open. A minted Trench controls an ERC-6551 account that holds its locked Resident. The canonical NFT images are the Trench ground plan and Resident portrait. The cabinet also offers a textured view of the Trench.

[Wallet operator](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/gen0-draw/) · [Witnessed public preview](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/gen0-draw/witness) · [Four-pair cabinet](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/gen0-batch.html)

## Evidence and replay

| Record | What it establishes |
| --- | --- |
| [Public preview commitment](witness/commitment.json) and [observation](witness/receipt.json) | The issuer published the ordered design pools, shuffle rule and future evmnet round **23,027,500** before the scheduled release on 7 December 2026 at 00:32:52 UTC. The observation records the public signature, its verification block, the preview seed and four assignments. [Public commitment revision 3a8ed4c](https://github.com/introducingai/trenches/commit/3a8ed4cf917a9790c2a90022d4a1b7c1586fd369) |
| [Deployment preflight](deployment-preflight.json) and [beacon preflight](beacon/robinhood-preflight.json) | Read-only calls on chain 46630 checked the deployment bytecode and registry, estimated deployment gas and verified public beacon proofs. |
| [Local mint rehearsal](receipt.json) | A disposable EVM compared on-time delivery with delivery a week later, then minted four pairs, transferred one Trench and checked eight NFT records and all four account bindings. The transaction hashes in this file belong to that local chain. |

The public preview produces a reproducible pairing without reserving seats or issuing tokens. A wallet-signed run produces its own target round and seed, and the operator can export the resulting public-chain proof.

Use Node 22.13+ or 24, with `curl` available for the beacon checks. Start in the repository root. The deployment preflight needs the Robinhood testnet RPC. The beacon checks and witness replay also read the public drand archives.

```sh
cd nft
npm ci --omit=optional --ignore-scripts
npm run check
npm test
npm run rehearse:public-draw -- /tmp/gen0-local-mint.json
node rehearsal/public-draw/manifest.mjs /tmp/gen0-draw-manifest.json
node rehearsal/public-draw/preflight.mjs /tmp/gen0-draw-manifest.json /tmp/gen0-deploy-preflight.json
node rehearsal/public-draw/beacon/check-rpc.mjs
node rehearsal/public-draw/witness/observe.mjs verify rehearsal/public-draw/witness/receipt.json
```

The local rehearsal uses public historical round 1,000,000 and a simulated chain clock. The witness replay fetches the exact precommitted round, verifies its BLS signature at the observation's original Robinhood block, recomputes the preview assignments and compares the entire saved record. It requires an RPC that still serves that block. The preview uses the seed domain recorded in the commitment. A deployed draw instead hashes the ABI-encoded chain ID, Trench contract address, sealed catalogue hash, target round and SHA-256 of the raw signature. Both paths independently shuffle the two ordered pools using the recorded Fisher–Yates rule.

## Run a wallet-signed testnet draw

1. Open the wallet operator with an EVM browser wallet funded with Robinhood test ETH. Connect the issuing account on chain **46630** and choose **Prepare a new draw or resume mine**. Preparation reads the network. Review the estimate and approve each transaction separately in the wallet. The mint price is zero and the sender pays network fees.
2. Deploy, store the artwork pages, register the eight recipes, then freeze the catalogue. The operator can group pages or recipes when the RPC accepts the estimate. The release contains 22 pages, 59 unique fragments and a final catalogue hash of `0x7166a3b631396cdde9be72ee67fe6cad2d197feb2bc872e7bf49875353c06a33`. Each recipe verifies the exact SVG and JSON bytes on chain. Save the draw address, deployment transaction hash and share link.
3. Share the draw link with participants. Anyone can inspect by address without connecting a wallet. Each participant chooses how many of the remaining seats to reserve for their connected address. A single address can reserve all four. The contract accepts recipients with no deployed code. Seats fill in transaction order. The final reservation fixes the first three-second evmnet round scheduled at least five minutes after that block's timestamp.
4. After the displayed release time, refresh and estimate the reveal. Any wallet can deliver the fixed round's 64-byte signature. The operator tries three public drand archives. If they are unavailable, paste an archived signature for that same round or retry later. Incorrect signatures revert. Delivery has no expiration.
5. Mint the remaining pairs. Any wallet can pay the fee, and each pair goes to the holder recorded when its seat was reserved. After all four mint, choose **Verify artworks and download proof**. The operator reads both token URIs per seat at one canonical block, checks the JSON and SVG hashes, and verifies Resident custody, its locked status and the account controller. Transferring a Trench to another code-free address transfers control of the paired account.

To resume, open the same draw in the original browser profile and reconnect the issuing wallet for any outstanding artwork uploads. An address and deployment transaction hash are sufficient to inspect a deployed draw from another browser. For an interrupted signature prompt, refresh and check wallet activity. Use **Reconcile request** with the original or replacement transaction hash. **Clear unsubmitted request** is available after two minutes only if the RPC shows no known transaction and the nonce is still unused. If a different transaction consumed the planned deployment nonce, the operator can prepare a replacement deployment address.

## Build the operator

With the NFT dependencies installed, run these commands from the repository root. The operator bundle embeds the SHA-256 of the exact manifest it serves. The cabinet builder uses the Field artwork and the observed round's receipt to render the four preview pairs. Publish the bundled browser files under `/gen0-draw/` and serve the generated cabinet HTML at `/gen0-draw/witness`.

```sh
npm ci --prefix field
node nft/rehearsal/public-draw/operator/build.mjs /tmp/gen0-draw-site /tmp/gen0-draw-manifest.json
FIELD_WEB_DIR=$(mktemp -d)
curl -fsS https://the-trenches-field-rehearsal.z3c4.chatgpt.site/pair-relief-v1.mjs -o "$FIELD_WEB_DIR/pair-relief-v1.mjs"
node nft/rehearsal/public-draw/witness/build-page.mjs "$FIELD_WEB_DIR" nft/rehearsal/public-draw/witness/receipt.json /tmp/gen0-witness.html
```

## Production limits

This release targets a free, four-pair testnet run with new artwork storage for each deployment. The issuer pays the upfront page-storage cost. Use the operator's per-transaction estimates when funding the wallet. The public deployment preflight covers the constructor only. Reservations have no per-wallet cap and can remain open indefinitely if fewer than four seats fill.

After close, a threshold of drand operators can withhold the round, and the chain's block timestamp influences which future round is selected. If the fixed round is permanently unavailable the draw stays pending. There is no administrative redraw. Review these assumptions alongside participation rules, contract-wallet support, media storage costs and the contract code before a paid or mainnet release.

[Beacon implementation and upstream sources](beacon/README.md)
