# Buyer-claims marketplace fixture

The ownership integration test deploys Seaport 1.6, its ConduitController, and a fresh Conduit on local Anvil. All three use the official deployment bytecode in the pinned `@opensea/seaport-js@4.0.7` package. Seaport reports its version on chain. The controller opens the Conduit's channel to that Seaport instance. [Package and release artifacts](https://www.npmjs.com/package/@opensea/seaport-js/v/4.0.7)

The seller approves the Conduit and signs an ordinary EIP-712 fixed-price listing. The buyer calls `fulfillOrder` with native ETH. The helper checks the order hash in Seaport's fulfillment event, the new owner, and the exact ETH received by the seller. It reads the EVM call trace to confirm that the Conduit called `transferFrom(seller, buyer, tokenId)` on the token. The surrounding ownership test checks the separate buyer claim. [Seaport interface](https://docs.opensea.io/docs/seaport-interface)

This fixture covers one local Seaport settlement route. The OpenSea website, hosted order book, additional marketplace contracts and public networks require separate integration checks.
