# The draw beacon

The draw verifies unchained League of Entropy evmnet signatures against its fixed BN254 group public key. The verification contract uses the EVM precompiles on the destination chain. Any account can submit the signature for the scheduled round. An unavailable relay delays delivery. Once the signature is public, another relay or a saved copy can supply the same proof even after thousands of EVM blocks. A permanent loss of that beacon round would leave this batch waiting.

The signed message is the Keccak-256 digest of the big-endian eight-byte round number, mapped to G1 with the evmnet domain. Each signature contains two 32-byte G1 coordinates. The output is SHA-256 of those exact 64 bytes. Beacon round 1 is scheduled at Unix time 1727521075. The period is three seconds. A threshold of beacon operators could collude or withhold output. Commitment timing also depends on the chain’s block timestamp. The caller cannot choose another round or public key.

## Verification

From the repository root, with the locked NFT dependencies installed, run:

```sh
node --test nft/rehearsal/public-draw/beacon/beacon.test.mjs
node nft/rehearsal/public-draw/beacon/check-rpc.mjs
```

The second command needs curl, the official Robinhood testnet RPC and a drand relay. It executes the embedded verifier in a temporary EVM creation call and cross-checks the same proofs against the published OpenVRF testnet router. All RPCs are read-only. Installing the verifier alongside the collection removes any need for the router owner to allowlist the draw or for a funded third-party relayer to call back.

At Robinhood testnet block 161,931,416 the verifier accepted rounds 1,000 and 23,027,304 and rejected the wrong round and an invalid point. The same two signatures succeeded in read-only calls to the public comparison router. The original block hash, signatures, public beacon outputs and router runtime hash are recorded in `robinhood-preflight.json`. The local integration fixtures are unmodified signature and randomness hex from the public drand relay, including adjacent rounds 1,000,000 and 1,000,001.

## Upstream

The MIT-licensed files in `vendor` are byte-identical copies of the components used by randa-mu’s EvmnetRegistry, revision `11af179a8287d978659aae07adb66aa60f64b8a6`. Its public key and domain are the basis for Evmnet.sol. This is also the BLS dependency pinned by Robinhood-OSS/OpenVRF revision `9fb960cfc4d41e38f9d3057bf547e0d9cdcd4cc2`. The router is used only as an independent cross-check, with its code hash pinned by the verification script.

- [drand public networks](https://docs.drand.love/developer/).
- [Live evmnet chain parameters](https://api.drand.sh/04f1e9062b8a81f848fded9c12306733282b2727ecced50032187751166ec8c3/info).
- [Pinned EvmnetRegistry](https://github.com/randa-mu/bls-solidity/blob/11af179a8287d978659aae07adb66aa60f64b8a6/src/demos/EvmnetRegistry.sol).
- [OpenVRF testnet evidence](https://github.com/Robinhood-OSS/OpenVRF/blob/9fb960cfc4d41e38f9d3057bf547e0d9cdcd4cc2/docs/robinhood-testnet-evidence.md).
