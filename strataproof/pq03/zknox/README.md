# ZKNox ML-DSA-65 prior art

The primary verifier in this entry is ZKNox's published ML-DSA-65 contract from ETHDILITHIUM at `4c370bb5ff90d98e1ce8fb96f867126f0fbb9046`. The Strata studio supplied the PQ-03 adapter and replay. The entry forms part of the prize bar and is ineligible for an award. [Upstream verifier](https://github.com/ZKNoxHQ/ETHDILITHIUM/blob/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046/src/ZKNOX_dilithium65.sol)

## What the meter pays for

The published verifier accepts two SSTORE2 pointers. Its JavaScript implementation ordinarily expands the 1,952-byte public key off chain. PQ-03 gives every entrant the raw FIPS 204 key and charges the full first registration cost. The adapter implements that conversion on chain according to the upstream representation. It computes SHAKE256(pk, 64), expands the six-by-five matrix with SHAKE128 rejection sampling, decodes and transforms the six t1 polynomials, invokes the unmodified upstream setKey to store both 20,160-byte halves, and binds their pointers to SHA-256(pk). Submission of a pre-expanded key is unavailable through the adapter. Repeating registration of the same key is idempotent. [Upstream key representation](https://github.com/ZKNoxHQ/ETHDILITHIUM/blob/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046/js/mldsa65.js)

Verification calls the original contract through its raw message/context or digest overload. The adapter returns the raw boolean or checks the digest success selector. It returns false for unknown handles. A read-only simulation starts from an empty registry for each measured key. Setup includes its own transaction and both contract creations. Verification includes its separate transaction, the common meter and adapter dispatch. The two studio entries use their existing stateless lane. The published comparison measures this adapter and its full setup under PQ-03's ABI.

## Reproduce

With Node and Foundry Anvil installed, run these commands from this directory. The local check uses the adjacent published PQ-03 corpus. Anvil must support the Osaka hardfork.

```sh
npm ci --ignore-scripts
npm run check:build
npm run check:local
```

The compiler is solc 0.8.30, commit 73712a01, via IR, Osaka, 1,000,000 optimizer runs. It compiles the unmodified verifier and adapter separately to preserve upstream source unit names and bytecode. The helper uses the published raw runtime and its upstream initialization wrapper. The entry has no proxy, upgrade path or constructor storage. Deploy the helper, then the verifier with the helper address, then the adapter with the verifier address. The artifact contains ABI, creation bytecode, runtime template and compiler immutable offsets for each component. In this build, immutable 25 in the verifier is the helper address. In the adapter, 47 is the verifier and 49 the helper. Each address occupies the low 20 bytes of its 32-byte word.

The local check compares both expanded halves with SHA-256 fingerprints from an upstream golden vector. It runs the 15 public NIST ACVP cases and six Captionist cases, checks changed digests and unknown handles, and verifies repeated registration creates no additional blobs. The match meter uses Robinhood testnet for official observations.

## Source credits

- ZKNox published the ML-DSA-65 verifier, packed arithmetic and key representation. The vendor directory preserves the required Solidity compiler input files and upstream license notices. [ETHDILITHIUM](https://github.com/ZKNoxHQ/ETHDILITHIUM/tree/4c370bb5ff90d98e1ce8fb96f867126f0fbb9046)
- The SHAKE sponge and the Keccak-f[1600] helper include Fireblocks' MIT-licensed work. The helper's keccak256 is `0x4afb4435879cdf8e50474c7aab2bc3a679caed432550ad6dba64f509309a817b`. [Fireblocks verifier](https://github.com/fireblocks-labs/evm-ml-dsa-verifier/tree/cca262b)
- SSTORE2 comes from 0xsequence at the commit pinned by ETHDILITHIUM. [SSTORE2](https://github.com/0xsequence/sstore2/tree/0a28fe61b6e81de9a05b462a24b9f4ba8c70d5b7)
- The signature verification interface is from ZKNox's InterfaceVerifier submodule. [InterfaceVerifier](https://github.com/ZKNOXHQ/InterfaceVerifier/tree/5ec0596c7fad2fcdde8bdb2dd50565858c84007c)
