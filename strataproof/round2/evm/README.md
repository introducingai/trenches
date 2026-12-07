# Strata photographic NFT on a local EVM

The rehearsal deploys an OpenZeppelin ERC-721 and the published Strata Press ML-DSA-65 verifier. The contract verifies the **same six signatures** as the portable profile. Three photographs have two representations each. The contract preserves the token ID, image dimensions and signed pixel digest across revisions. It stores the reader, encoded packet, signature and issuer’s public key in contract code reachable through state. A buyer receives token 2001 between its two revisions. A separate relayer submits the update.

Use Node 24.22.3+, on a platform supported by Foundry Anvil. From the extracted complete kit:

```sh
cd evm
npm ci
npm test
```

The test starts disposable local nodes, compiles with the locked dependencies, applies the published signatures, and checks the observations against evidence.json. After dependency installation it runs offline. No wallet or public RPC credentials are needed. STRATA_ANVIL can select an existing Anvil 1.7.1 executable. STRATA_EVM_NODE_MODULES can select a preinstalled dependency directory. Each chain uses 31337 and a deterministic collection address. Those intentionally reusable local domains are meant for reproducing the fixture. The committed signatures give no authority in a live Trenches collection.

## Reader and authorization

Clients can detect interface `0x07f70e7e` using ERC-165. Call `representationHead(tokenId)` for the active revision and signed statement digest. `representation(tokenId, revision)` returns its parent digest, dimensions, pixel digest and the packet, reader and signature digests. Resolve each digest with `blob(digest)`. The profile leaves previous versions available. The test reconstructs all six versions using the packet and allowlisted JavaScript reader fetched from the EVM, then compares every output RGB byte to its published reference. The reader needs a compatible JavaScript runtime with the standard DEFLATE decompressor. Clients should approve a reader before executing its code.

The profile signs a specific chain, collection, token, revision, parent, pixel identity, packet and reader hashes and sizes, and issuer key. The contract recomputes the signed message from actual submitted bytes and blocks an invalid signature, stale parent, changed reader, changed pixel commitment or a new representation that fails to shrink. Stored data uses SHA-256 addresses. Larger blobs split into chunks of at most 24,575 content bytes with a leading STOP byte. Each individual blob is limited to 128 KiB in this experiment.

Pixel equivalence is a separate executable check. A dishonest authorized issuer could sign a smaller malformed packet while repeating the original pixel digest; the EVM checks the signed commitment and byte count, while independent decoding detects the mismatch. The rehearsed assets pass both checks. A custom profile reader is needed to display these assets from the collection. Wallet transfers use the underlying ERC-721 transaction and approval rules. NFT ownership and the authority to accept a media representation are distinct. This implementation pins one research key and leaves production key governance open.

## Cost experiment

The direct path both authenticates and stores a revision in one call. The optional staged path lets anyone publish the byte-addressed packet, reader and signature ahead of acceptance. Each upload computes its own digest; uploading neither creates a token nor changes its active revision. The next call verifies the same signed message, checks that the current parent is still correct, and reuses already stored content. Historic data remains readable. This compares how much gas a *single transaction* requires and how much the *entire sequence* costs.

| Fixture measurement | Direct write and adoption, Cancun | Staged, Cancun | Staged, capped Osaka |
| --- | ---: | ---: | ---: |
| Largest individual transaction | 20,679,713 gas | 14,779,134 gas | 14,779,134 gas |
| Total storage and adoption across all six revisions | 111,898,867 gas | 114,097,217 gas | 114,097,217 gas |

The staged sequence spent 2,198,350 additional gas overall. Across the three improvements its final authorization transaction used 14,604,413 to 14,625,061 gas. A first contributor can prepublish shared bytes, but an issuer signature and the current parent must still validate for a revision to count.

The receipt includes direct and staged runs under Cancun for like-for-like costs, plus a separately replayed staged run under Osaka with the 16,777,216 transaction limit enabled. A test transaction requesting one gas unit over the limit must be rejected by the local node. Costs cover these exact image fixtures, with the first uploader paying to publish the shared reader. The local nodes have a 120,000,000 block gas budget. Deployment, wallet transfer, staged writes and representation adoption are reported separately. Source-profile compatibility, chain fees, economics and production suitability require measurements on the intended network.

The verifier initcode and runtime hashes are pinned to the Strata Press Rights v2 experiment. press-verifier.json records the original testnet address and reconstructs the verifier from the published deployment bytes. The receipt’s collection and verifier addresses refer to the disposable chains. [Strata Press evidence](https://strataproof.z3c4.chatgpt.site/downloads/press-rights-01.zip) · [EIP-7825](https://eips.ethereum.org/EIPS/eip-7825) · [EIP-170](https://eips.ethereum.org/EIPS/eip-170)
