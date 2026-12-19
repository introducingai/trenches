# Post-quantum witness for a complete photograph

A fixture witness signed a statement identifying the entire USGS-published JPEG behind token 3001. It covers all 739,913 bytes, the declared 1607 × 908 dimensions, the local chain ID and NFT address, and the order of the 31 storage pages. The witness uses ML-DSA-65. The ERC-721 contract created and transferred the token separately. The witness registry has no operation that can mint, transfer, or modify NFT ownership.

## Reproduce offline

From the extracted Round 2 kit, run these commands using Node 24.22.3 or later with native ML-DSA-65 support.

```sh
node fullsize/auth/verify.mjs
node --test fullsize/auth/verify.test.mjs
```

The verifier reads the complete JPEG, reads the dimensions from its JPEG frame header, checks every constituent page digest and the full file digest, recomputes the signed statement, and verifies the signature. With `dilithium-py==1.5.1` installed, `python3 fullsize/auth/crosscheck.py` independently recomputes the statement and checks the same signature using a different implementation. The entire artifact is available from the kit offline.

The SHA-256 fingerprint of the witness's raw public key is `49528003908dda0fe985c503c5c98b1e9a63512a6da4ff8eff1c8f298c6c2b94`. The one-time private key was generated and used in memory. A verifier establishes signer identity only relative to a key pin obtained through a trusted channel. A witness authorizes an archive endorsement; production issuance, trusted key registration and revocation would need their own policy.

## Verify on the local EVM

The test redeploys the same archive and every data-page address, recovers the complete JPEG, and checks that the NFT transfers. A separate witness registry then reads every page using EVM code reads, reconstructs the full JPEG in EVM memory and recomputes its SHA-256. It also checks the file identity against the archive contract, verifies the witness signature using the existing Strata Press verifier and records the message digest. The tests check the owner after recording the endorsement. The signature does not purport to identify the photographer or confer copyright.

With the native Anvil binary specified by the Round 2 EVM package and the dependencies in `fullsize/package.json`, run:

```sh
node fullsize/auth/replay-evm.cjs
node fullsize/auth/replay-evm.cjs --staged
```

Use `STRATA_ANVIL` to specify an existing Anvil binary and `STRATA_EVM_NODE_MODULES` for an external directory containing the listed dependencies. Each runner opens a fresh loopback-only chain, deploys all contracts, measures actual transactions and compares the results with published evidence. Full-file identity and NFT addresses match the original Shanghai storage test. The witness experiments use Cancun or Osaka to support the verifier's bytecode.

| Experiment | Scan gas | Verify and record gas | Total gas for endorsement |
| --- | ---: | ---: | ---: |
| One transaction, Cancun | Combined | Combined | 19,201,148 |
| Two transactions, Osaka | 5,120,476 | 14,175,790 | 19,296,266 |

The Osaka run enables the 16,777,216 per-transaction gas limit and explicitly observes rejection of a transaction above that limit. The first step records the digest of the bytes actually read. It grants no endorsement by itself. The second step checks the signature against that exact prepared message. Finalization before a scan, an altered signature and a duplicate endorsement all fail. The still archive's code and its page references are immutable. An application targeting a mutable external archive would need a new policy for which snapshot it accepts.

These figures exclude creating the file pages and token, as measured in the separate archive rehearsal. The Press verifier itself cost 4,263,613 gas to deploy in each fresh witness run. The one-pass registry cost 540,953 gas to deploy and the staged registry cost 608,446. Gas figures describe the named local forks. Evidence is in `evm-evidence.json` and `evm-staged.json`.

## Signed statement

The 32-byte signed message is SHA-256 of 12 fixed 32-byte EVM ABI words. They are the SHA-256 of ASCII `strata.archive-file-witness.v1`, chain ID, archive collection address, token ID, SHA-256 of ASCII MIME type, width, height, full file byte length, full file SHA-256, page count, ordered-page-list SHA-256 and raw witness key SHA-256. The ordered page list concatenates a 32-byte left-padded address word for each page in file order. All integers are unsigned, big-endian words. Signing uses the standard ML-DSA-65 algorithm with an empty FIPS context. The signed purpose word distinguishes an archive-file endorsement from a mint or representation update.

The post-quantum operation demonstrated here is signature verification for this file statement. Wallet signatures, chain consensus, storage availability and marketplace behavior have their own assumptions.

[NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [EIP-7825 transaction gas limit](https://eips.ethereum.org/EIPS/eip-7825)
