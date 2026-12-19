# PQ-03 stateless reference verifier

A single contract checks cold, unregistered ML-DSA-65 keys. It uses SKALE’s FIPS 204 verification library through two entry points. `verifyRaw(publicKey, message, context, signature)` takes the original NIST message and context bytes. `verify(publicKey, bytes32 message, signature)` takes the original Captionist digest and an empty context. Neither call writes storage. The constructor has no arguments, and the contract needs no factory or registered keys.

All fifteen NIST ACVP cases returned their expected verdicts, including twelve expected rejections. The six historical Captionist signatures verified. The local Anvil run and the official Robinhood Chain testnet RPC returned the same result for each call. The RPC ran `eth_call` at block **162352296** with a temporary runtime override at an unused address. The historical snapshot and the calldata for every case can be reconstructed from the receipt and public corpus. This qualification leaves the benchmark slot open for deployed contenders and the post-freeze held-out draw. [Qualification receipt](./robinhood-qualification.json)

## Rebuild and replay

From `pq03/reference`, use Node 24 and the included dependency lock. To repeat the local check, put Anvil on your path or set `ANVIL_BIN`.

```sh
npm ci --ignore-scripts
node compile.mjs
node qualify.mjs local
node qualify.mjs robinhood 0x9ad4ca8
```

The build pins solc-js 0.8.28, Cancun EVM, IR optimization and 200 optimizer runs. The init code is 12,880 bytes and the runtime is 12,854 bytes, within the EVM contract size limits. The replay checks the runtime’s Keccak-256, the canonical block hash and each expected boolean. The matched runtime has Keccak-256 `0x7cc5a2e080cee07cc7c4f8857d08682b9d13b9e02572746adc22a5002e0bc6af`. The artifact includes creation code, runtime, ABI, compiler settings and each source hash. [Compiler artifact](./artifact.json)

## Source and credit

The adapter calls the unmodified `MLDSA.verifyWithContext` and `MLDSA.verify` library functions. The two SKALE source files are MIT licensed at commit `088fee22dcacfc788fbf79bcc1b62daf4f26a5cf`. Their interface imports OpenZeppelin’s MIT-licensed IERC165 at the pinned submodule commit `acd4ff74de833399287ed6b31b4debf6b2b35527`. Both licenses are included under `vendor/`. SKALE describes its implementation as unaudited. [SKALE source](https://github.com/skalenetwork/mldsa-solidity/tree/088fee22dcacfc788fbf79bcc1b62daf4f26a5cf) · [OpenZeppelin source](https://github.com/OpenZeppelin/openzeppelin-contracts/tree/acd4ff74de833399287ed6b31b4debf6b2b35527)
