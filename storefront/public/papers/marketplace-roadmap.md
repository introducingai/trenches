# Building the Strata marketplace
## Current product, missing capabilities and acceptance gates

Delivery guide • 1 December 2026 • The Trenches by Mr G

Strata’s differentiator is an edition whose history, maker, dependencies and recovery evidence can be inspected. A competitive marketplace also needs reliable ownership discovery, orders, settlement, account identity and support. This plan connects those capabilities to a usable collector journey.

## Current release

The storefront provides a 4,000-plan catalogue, filters, dedicated edition pages, named resident crafts, a recent-activity view, protocol documentation and a multi-provider browser wallet chooser. Edition 0003 exposes the archived Captionist print and its local receipt. The two registered Robinhood canaries have live contract readers and external market links.

The profile and portfolio added in this release use the connected wallet. Portfolio coverage is limited to two registered specimen contracts. The reader checks chain, contract, token, owner, read block and transfer policy. It compares the current specimen artwork to the pinned image digest. A changed image requires review. Unavailable reads remain visibly incomplete. An empty result only describes the registered scope.

The profile is a wallet view. A wallet connection supplies an address but does not establish a signed server session, verified biography or public account. The product currently exposes external trading links. It does not create or settle orders itself.

## Capability map

| Capability | Available now | Required to complete it |
| --- | --- | --- |
| Discovery | Plans, resident filters, edition detail | Collection indexing, cross-collection search, sort by verified market data |
| Wallet | Installed-provider choice and account changes | Mobile connector, QR flow, chain handling and real-extension test matrix |
| Profile | Connected-wallet identity and settings | Signed login, public profile storage, avatar and biography, account linking |
| Portfolio | Two registered canaries, current holder and lock checks | Historical transfers, token-bound custody, collection adapters and pagination |
| Strata evidence | Local receipt and protocol explanation | Block-pinned historical reader, dependency resolution, independent replay, authorization evidence |
| Market data | External canary links and limited activity | Supported-chain order feeds, durable indexing, reorg handling, stale-order detection |
| Trading | External marketplace handoff | Create, sign, cancel and fill orders with simulation and fee breakdown |
| Publishing | Studio-maintained inventory | Creator submission, registration, rights review and test vectors |
| Social | Ecosystem activity | Following, notifications, moderation, reporting and durable preferences |
| Operations | Build and source checks | Monitoring, quotas, support, backups, restore rehearsals and incident handling |

## 1. Account and ownership foundation

Use chain ID, contract address and token ID as the asset identity. Catalogue plan IDs remain a different namespace. Every ownership result needs a block and source. A transfer should invalidate stale portfolio entries and owner-only actions. Wallet changes and overlapping fetches must never show the previous wallet’s holdings as the new account’s.

For public profile editing, add a signed login challenge with nonce, origin, expiry and replay protection. Profile metadata needs a durable store, length limits and safe rendering. A display name is separate from the wallet or contract identity. Editing authorization must be enforced server-side.

Acceptance: account switching, rejected connections and disconnects clear stale state. A transfer updates both portfolios after the chosen confirmation policy. Refresh, deep links and mobile layouts work.

## 2. Protocol registry and enforcement

Register each collection’s chain, deployment, interface revision, custody policy, rights, supported presses and dependency commitments. A registry entry can enable a decoder. It is not sufficient evidence that every token or section satisfies that decoder.

For a claimed section, pin a block, check interface and revision, recover Ground and each parent, recompute commitments, fetch bounded byte parts, verify dependency code and hashes, and replay a supported press. Resolve authorization at acceptance and verify relevant signatures and quorum. Keep attribution distinct from caller and payer.

Expose individual results such as ownership read, commitment matched, replay complete and witness evidence checked. Unsupported definitions, missing dependencies, unavailable RPCs and failed checks need their own states. Never turn unknown results into a certified badge.

The current portfolio enforces registered specimen identity and lock rules in its display. Contract transfer restrictions enforce onchain custody. Full Strata conformance remains a reader milestone. A marketplace cannot prevent a third-party contract from behaving differently merely through its UI.

Acceptance: tampered recipes, substituted contracts, wrong chains, changed code, stale parents and insufficient authorization cannot receive the corresponding verified status. A valid unsupported profile stays inspectable with its limitation.

## 3. Index and market data

Ingest transfers and relevant protocol events from deployment blocks, checkpoint progress and reconcile against live contract reads. Handle duplicate events, reorganizations and rollback. Index beneficial control through token-bound custody separately from direct token ownership.

Add a supported-chain order feed and calculate listed count, floor and volume from valid scoped data. Publish currency, time range and freshness. Expired, filled, cancelled or unfulfillable orders must leave actionable results. Missing coverage should say unavailable.

OpenSea documents APIs for metadata, account assets, orders, analytics and events. Seaport provides order settlement. Robinhood API coverage, deployment addresses, access terms and rate limits must be verified for the actual integration before enabling transactions. Magic Eden’s documentation currently labels its EVM API deprecated, so its interface is a product reference while its API needs a fresh availability decision.

Acceptance: a reconciled sample matches chain state, outages preserve freshness labels and restored indexing resumes without double counting.

## 4. Settlement and an evolving artwork

Implement listing creation, approval, signing, cancellation, item offers and purchase fulfillment. Before signing, show chain, token, payment asset, amount, fees, expiry and transfer policy. Simulate fulfillment and handle rejection, replacement, confirmation and failure without duplicate execution.

A Strata sale also needs an explicit artwork policy. A buyer may purchase the token with its current evolving history, or an order may bind an expected head commitment. If an expected head must be enforced, use a reviewed settlement mechanism that rejects a mismatch onchain. A browser check alone can become stale before inclusion.

Wallet-bound residents receive inspection controls. A transferable trench may become eligible for listing only after ownership, approvals, policy and order support are established. Historical credit survives the transfer.

Acceptance: expired orders, incorrect chain, revoked approval, changed ownership, changed head and repeated requests have defined tested outcomes. Complete a real low-value rehearsal with separately authorized signing before enabling public purchases.

## 5. Independent artists and extensions

Add a collection submission flow with rights, source, profile definition and reproducible fixtures. Run conformance checks before publication, preserve revision history and disclose the curator’s role. Offer portable section downloads and independent reader instructions.

Creator fees, royalties, market fees and protocol maintenance funding need adopted policies. Royalty metadata and actual settlement enforcement must be described accurately. Collection registration should include migration and retirement behavior.

Acceptance: another artist can register a compatible collection, a collector can inspect it, and a second implementation can reproduce one historical section.

## Suggested build sequence

Complete the scoped account and portfolio experience first. Next build the registry and reader checks together with transfer indexing. Add supported order reads before transaction writing. Introduce listing and purchase only after settlement rehearsal. Expand profile editing, notifications and creator publishing around those reliable paths.

The immediate next engineering milestone is a durable asset index plus one public-chain historical reader adapter. That will let the portfolio show actual Strata histories across multiple works instead of a fixed specimen registry.

## Sources and related reading

[The Trenches whitepaper](../trenches.html)

[Strata technical paper](./strata.pdf)

[OpenSea API overview](https://docs.opensea.io/reference/api-overview)

[Seaport overview](https://docs.opensea.io/docs/seaport)

[Magic Eden developer portal](https://docs.magiceden.io/)
