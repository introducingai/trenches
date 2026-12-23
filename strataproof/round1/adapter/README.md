# Proposed token media companion · Round 1

The local pilot starts with a genuine OpenZeppelin ERC-721 and a token ID. An independent reader discovers a collection-endorsed media resolver, checks its profile, and retrieves every pixel of an animation from EVM bytecode. The collection and each token retain their ordinary ERC-721 transfer and approval rules. The resolver has no privileged relation to those operations.

## Discovery

1. Call ERC-165 `supportsInterface(0x355e6c40)` on the collection, then call `strataMediaResolver()`. This is an optional proposed extension.
2. Check the resolver's ERC-165 ID `0x8dc40234`. Call `mediaOf(collection, tokenId)` for the pair. The answer consists of a profile identifier, reader contract address, expected Keccak-256 of that runtime, and SHA-256 of the ordered RGBA8888 pixels. The fixed profile here is Keccak-256 of UTF-8 `strata.motion.s1.indexed/1`.
3. Confirm the reader's runtime hash. For this S1 profile, `packet()` yields all media bytes with width, height, frame count, frame rate and palette. `frame(index)` returns one displayed frame and `rgba()` renders the full clip. An alternative convenience method `rgbaOf(collection, tokenId)` also recomputes the expected RGBA digest before returning the pixels.

The demonstration resolver binds exactly three existing local test tokens, #7001–7003, at construction. It checks their existence, pins each reader's code hash and expected RGBA, and only answers for the named collection after explicit issuer endorsement. The fixture allows one endorsement. All reads are public, and the registered content remains bound after an ordinary transfer. The fixture has no burning mechanism.

A runtime code hash by itself cannot prove that foreign code is self-contained or immutable in behavior. This benchmark uses only the locally replayed S1 reader bytecode, which contains the complete packet and decoder. The optional interface remains a project proposal. Existing production Trenches tokens have made no endorsement, and the public-chain behavior of particular wallets or marketplaces has not been tested. Clients must implement this profile or use their own generic display path for RGBA and its timing.

## Replay

Use the package versions in `package.json`, Node 24 and a sibling Round 1 source checkout.

```sh
npm install
node verify.cjs ../evm/challenger-deployments.json ../science/round-one.mjs evidence.json
```

This creates a disposable in-process Shanghai EVM. The script deploys each published independent-challenger initcode packet, an ERC-721 test fixture, the adapter and a test-only gas probe. It checks all 36 rendered frames against the original corpus, the ERC-165 declarations, issuer-only endorsement, incorrect identifiers, unauthorized transfers and ordinary transfers. Local addresses in `evidence.json` exist only for this run.

In this configuration the adapter cost 565,450 gas to deploy for three bindings and 47,430 gas for one issuer endorsement. A cold lookup cost 17,940 measured gas per token. Calling the convenience method to check the entire pixel stream onchain added about 292,100 gas to a direct full read. The evidence separates these costs from deploying the media readers and from the 903,779 gas used to create and mint the local test collection. All gas figures describe this fixture and local EVM settings.
