# Strata still-image representation profile, draft 1

An NFT can keep the same photograph while its issuer adopts a smaller way to store it. The permanent identity in this draft is a chain, collection, token ID, width, height and SHA-256 digest of the reference RGB8 pixels. Pixels are top-to-bottom, row-major RGB triples. Each accepted revision names its parent, packet and reader. Earlier signed packets remain available for replay.

**Demonstration.** Three public-domain photographic derivatives use token IDs 2001–2003 on a disposable EVM, chain ID 31337, collection `0xe7f1725e7734ce288f8367e1bb143e90bb3f0512`. The same six ML-DSA-65 signatures are verifiable in Node, an independent Python implementation and the local EVM. Generation used an in-memory fixture key. The raw public-key SHA-256 fingerprint is `e3d4359a83140a785e6d9d1a8bc1597e726d11b88d08c7a55550009d139c0a9c`. Use the experiment's actual deployments and gas receipts in the EVM portion of the kit for cost comparisons.

## Reproduce the decision

From the extracted kit, run the following with Node 24.22.3 or later with native ML-DSA-65 support.

```sh
node profile/verify.mjs
node --test profile/verify.test.mjs
```

The verifier loads the pinned reader, checks all six issuer signatures and parent links, remeasures each packet and the reader, and decodes each packet. Every output RGB byte must equal its public reference photograph. A standalone second implementation also reads the same ABI words, checks each signature, decodes each packet and remeasures its costs. Run `python3 profile/crosscheck.py` with `dilithium-py==1.5.1` installed to reproduce that check.

A compute contributor supplies a packet to the offline gate with `node profile/verify.mjs --candidate 2001 /path/to/new.ssp`. The gate resolves the current signed head, decodes the supplied packet, recomputes its cost and emits an unsigned next-revision claim only if it qualifies. Anyone can search or reproduce. The registered issuing key authorizes adoption. These are distinct from owning or transferring the NFT.

## Acceptance rules

1. Genesis has revision zero and a zero parent. Each subsequent revision must use the next consecutive number and the previous accepted claim digest. The stateful verifier must have the canonical current head before accepting an update.
2. Preserve the collection, chain, token, exact pixel identity and dimensions. Bind both the encoded packet and the reader by their SHA-256 digests and lengths.
3. The experimental cost is complete packet bytes plus the pinned JavaScript reader bytes, measured from real files. Adoption requires strict reduction. Reader version 1 uses platform DEFLATE; the browser or runtime supplies its implementation. The contest reports this dependency, a shared-reader corpus total, conventional lossless baselines and local gas separately. No universal compression or lifetime fee improvement follows from a particular score.
4. Use the native ML-DSA-65 FIPS 204 signing operation on the 32-byte digest below, with an empty FIPS context. The signed purpose tag separates representation updates from other actions. Verify against the authorized raw 1,952-byte public key. A valid signature is 3,309 bytes. Every state change must satisfy authorization and the profile's rules.
5. The local EVM verifies the signature and commitment to available packet/reader bytes, enforces parent links, identity continuity and strict size reduction. Pixel equality is independently checked by decoding outside the contract. A dishonest authorized issuer could sign incorrect content that passes the contract's byte and commitment checks; readers can detect this by reconstruction. Trustless onchain enforcement of pixel equality would require a matching decoder or a separate proof.

## Exact signed message

The signed message is `sha256(abi.encode(...))` of 14 static, 32-byte ABI words in this order. Integers are unsigned big-endian and the address is left-padded. The parent is the prior message digest; the signature encoding is outside that digest.

| Position | Type | Meaning |
| --- | --- | --- |
| 1 | bytes32 | SHA-256 of ASCII `strata.still.representation-issuer.v1` |
| 2–5 | uint256, address, uint256, uint256 | Chain ID, collection address, token ID, revision |
| 6 | bytes32 | Parent message digest |
| 7–8 | uint256, uint256 | Width and height |
| 9–11 | bytes32, bytes32, uint256 | Pixel digest, packet digest, packet bytes |
| 12–14 | bytes32, uint256, bytes32 | Reader digest, reader bytes, SHA-256 of raw issuer public key |

The JSON represents 32-byte digests as lowercase hexadecimal without a prefix, integer chain and token IDs as decimal strings, and the collection as a lowercase `0x` address. The signed binary grammar is fixed independent of JSON formatting.

## Credible growth

A new reader, pixel interpretation or cost rule requires a separately named profile, published fixtures and another implementation that agrees on both accepted and rejected cases. Comparisons on unseen photographs give evidence of generalization. The production issuer policy must identify the trusted collection and key source, current head, key rotation, revocation and rules for historic signatures. Production deployments can choose a governed authorization policy. This release demonstrates a single fixture authority and omits a rotation mechanism. Distribution of an entirely replaced policy and verifier can mislead a recipient who has no independent trust anchor.

The post-quantum claim covers issuer authorization of the precise representation transition. Public-chain consensus, transaction envelopes, NFT transfers, data availability and future algorithm migration retain their own security assumptions. SHA-256 commitments and lossless encoding are distinct primitives. This draft proposes an opt-in application profile; recognition by other collections, wallets or a standards body requires independent adoption.

[NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [ERC-721](https://eips.ethereum.org/EIPS/eip-721)
