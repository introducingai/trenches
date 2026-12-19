# Studio SHAKE-256 verifier

StudioShake65 checks unregistered ML-DSA-65 keys through the same external-message and 32-byte digest interfaces as the studio reference. Every key arrives in the verification calldata. Per-key setup therefore costs zero gas for both contracts. Contract creation is a separate, one-time cost.

## What changed

The SHAKE-256 rate is 136 bytes. The port loads its 17 little-endian lanes with the unrolled absorb routine published by Fireblocks and used by ZKNox. The permutation for a single stream copies each 64-bit lane into all four quarters of an EVM word. A rotation of that 256-bit word then rotates each identical lane by the same amount. This removes the inter-lane masks from the repeated rotations in all 24 Keccak-f rounds. The local permutation needs no shared helper deployment. Separate public-key, message and signature inputs use the FIPS 204 encoding and SHAKE padding from the reference.

The reference also uses distinct parallel streams when expanding the ML-DSA matrix and when hashing the final message block together with the challenge seed. Those calls retain SKALE’s packed permutation so each independent stream keeps its own 64-bit lane. The compiler applies both substitutions to the pinned upstream source and records the hash for every compiler input.

## Local rehearsal

Both runtimes passed all 15 public NIST verdicts and all six original Captionist signatures on a disposable Cancun EVM. The fixed STATICCALL meter measured **54,832,425 gas** across six Captionist verifications for the reference and **51,499,497 gas** for StudioShake65. That averages **9,138,737.5** and **8,583,249.5** respectively. These public fixture measurements precede the held-out draw. [Case-by-case local receipt](./local-check.json)

The runtime occupies 14,475 bytes, with SHA-256 `0c567409c5858df395ccbe4d833ae5c5417adf3d7e550b5cee5fcec09bf61393`. The creation code is 14,501 bytes. Use Node 24 and Anvil on PATH (or set `ANVIL_BIN`). From this directory:

```sh
npm ci --ignore-scripts
node compile.mjs
node compare-local.mjs
```

The build uses solc-js 0.8.28, Cancun, via IR and the reference optimizer settings. The comparison runs against loopback Anvil with temporary code overrides. It submits no transactions. [Compiler artifact](./artifact.json) · [Reference source and licenses](../reference/README.md)

## Source credit

The ML-DSA verification and the four-stream permutation are from SKALE’s MIT-licensed verifier, commit `088fee22dcacfc788fbf79bcc1b62daf4f26a5cf`. The studio generated the single-stream permutation from the FIPS 202 lane schedule. [SKALE source](https://github.com/skalenetwork/mldsa-solidity/tree/088fee22dcacfc788fbf79bcc1b62daf4f26a5cf) · [FIPS 202](https://csrc.nist.gov/pubs/fips/202/final)

`ShakeAbsorb.sol` adapts the MIT-licensed absorb routine from ZKNox’s ML-DSA-65 revision, which credits Fireblocks’ `FastKeccak170.sol`. This entry ports the absorb routine and uses its own in-process permutation path. [ZKNox source](https://github.com/ZKNoxHQ/ETHDILITHIUM/blob/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046/src/ZKNOX_shake_fast.sol) · [Fireblocks source](https://github.com/fireblocks-labs/evm-ml-dsa-verifier/blob/cca262b537a5ac2ee55efb427e5c61de0308e566/src/FastKeccak170.sol) · [MIT license notices](./LICENSE-SHAKE)
