# PQ-01 prepared-key press

The research press uses ZKNox’s ML-DSA-65 verifier on Robinhood Chain Testnet (46630). A controller registers its 1,952-byte public key with the same Strata adapter measured in PQ-03. That registration is available to every subsequent batch signed by that key through this adapter. The benchmark pays the full cost of the first registration. The edition contract is deployed separately.

## Authorization

1. Call the adapter’s `prepareKey(bytes)` with the raw public key. Anyone can relay this transaction. The adapter expands the key, writes two 20,160-byte SSTORE2 blobs through ZKNox’s key writer and records their pointers under the SHA-256 of the raw key. Repeated calls with the same key reuse that state.
2. Construct `PreparedFinitePress(editionId, keccak256(rawPublicKey), cap)`. The constructor starts the edition at epoch 1 with zero impressions issued.
3. Fetch `openingDigest(header)` from this press and sign its 32 bytes using ML-DSA-65 with empty context. Submit `open(header, rawPublicKey, signature)`. The press checks the edition’s controller commitment, verifies the signature through the prepared-key adapter, and records the authorized Merkle root. The signed domain binds the release, chain, contract, edition, controller, cap and batch header.
4. A relayer calls `issue(epoch, nonce, index, number, recipient, path)` for each impression. Revocation uses `revocationDigest` and the same controller and prepared-key checks. The new digest domain is `strata.pq01.expiring-press.zknox.v2`.

The press pins the runtime hashes of the adapter, verifier and helper when it is created and whenever it verifies a signature. The edition retains the earlier press’s seven-day maximum window, epoch revocation, signed nonce, 32-leaf maximum, recipient binding and per-impression cap enforcement. The compiler checks the original implementations of those controls against this source on every build. The API takes the raw key on each signed operation, so the opening gas includes that calldata.

## Build and attribution

From the repository or replay-kit root, run the following to reproduce the compiled press and verify its creation and runtime bytecode against the release artifact.

```sh
npm ci --prefix pq01/press --ignore-scripts
node pq01/adoption/contract/compile.cjs --check
```

The original ML-DSA-65 contract, packed arithmetic and expanded-key format are by ZKNox. Strata uses the published verifier at commit `4c370bb5ff90d98e1ce8fb96f867126f0fbb9046`. The fixed adapter handles raw-key expansion and registration. [ZKNox source](https://github.com/ZKNoxHQ/ETHDILITHIUM/tree/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046) · [Adapter source and build](../../../pq03/zknox/README.md) · [Mined component deployments](../../../pq03/prior-deploy/deployments.json)

The upstream source headers and MIT notices are included with the code. ZKNox and Fireblocks contributed the SHAKE implementation. The key blobs use 0xsequence’s SSTORE2, and the verifier uses ZKNox’s InterfaceVerifier interface. [ZKNox license](../../../pq03/zknox/vendor/LICENSE-ZKNOX) · [SHAKE license](../../../pq03/zknox/vendor/LICENSE-SHAKE) · [SSTORE2 license](../../../pq03/zknox/vendor/LICENSE-SSTORE2) · [InterfaceVerifier license](../../../pq03/zknox/vendor/LICENSE-INTERFACEVERIFIER)
