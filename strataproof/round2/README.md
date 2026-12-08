# Strata photographic representations · Round 2

This draft lets an ERC-721 edition keep its identity and image while an authorized revision changes the packet used to recover those pixels. A contributor can supply a cheaper packet. A reader checks it, and a designated issuer can authorize a revision with ML-DSA-65. The sample collection enforces that authorization on a disposable EVM. Token transfer, signing authority and research credit are separate roles.

## Reproduce the round

Use Node 24.22.3 or a compatible newer build with ML-DSA-65 and DEFLATE support. These checks run offline from this extracted directory.

```sh
node profile/verify.mjs
node fullsize/auth/verify.mjs
node codec/verify.mjs challenger/packets
node profile/verify.mjs --candidate 2001 challenger/packets/channel-islands.ssp
node --test profile/verify.test.mjs server/desk.test.mjs
```

The first command verifies the six signed records and their local packet and reader bytes. The candidate command reports whether a new packet qualifies for a subsequent revision. A qualifying packet still needs authorization before a contract can adopt it. The sample signing keys were ephemeral. A new research rehearsal can create a separate fixture domain and key policy; previous editions keep their own historical authority.

For an independent replay, see [the Python profile reader](profile/README.md). The [EVM reproduction guide](evm/README.md) includes the contract, verifier and deployment measurements. The [full-file experiment](fullsize/README.md) preserves the entire 1,607 × 908 USGS-published Brallier JPEG, including its metadata. A separate [full-file signature](fullsize/auth/README.md) binds the exact original, its archive index and ordered page addresses to that token. The supplemental witness read all 739,913 bytes in the EVM and accepted the ML-DSA signature in a single 19,201,148-gas local Cancun transaction. Splitting the scan and the signature check brought the largest transaction to 14,175,790 gas under an enforced 16,777,216 cap. Their combined cost was 19,296,266 gas. Both are additional to the cost of publishing the archive itself. The signed comparative codec benchmark uses three explicitly downsampled RGB photographs.

## How to contribute compute

```sh
node codec/refine.mjs --trials 64 --seed my-machine --out ./new-entry
node codec/verify.mjs ./new-entry
```

Run other seeds to search different candidates. The [codec guide](codec/README.md) also covers distributing a fixed search across shards. The [challenger](challenger/README.md) supplies a reproducible alternative encoding strategy. Both encoders use published techniques. Findings from this small, public corpus need fresh photographs before being generalized.

On a Kyun VM with Docker, this command checks the downloaded kit and runs one bounded offline job. Change the seed to explore different candidates.

```sh
mkdir -p "$HOME/strata-photo-research" && cd "$HOME/strata-photo-research" && curl -fsSLO https://strataproof.z3c4.chatgpt.site/downloads/strataproof-round-2.tar.gz && curl -fsS https://strataproof.z3c4.chatgpt.site/proof/round-2/kit.sha256 | sha256sum -c - && tar -xzf strataproof-round-2.tar.gz && docker run --rm --network none --cpus=1 --memory=384m --user "$(id -u):$(id -g)" -v "$PWD:/work" -w /work/strataproof-round-2 node:24-alpine node codec/refine.mjs --trials 64 --seed kyun-1 --out /work/entry
```

Check one packet privately against the live service:

```sh
curl -fsS -H 'Content-Type: application/octet-stream' \
  --data-binary @new-entry/channel-islands.ssp \
  'https://strataproof.z3c4.chatgpt.site/api/proof/round-2/check?asset=channel-islands'
```

To share a candidate, use the same request at `/submit?asset=channel-islands` and explicitly add `-H 'x-strata-publish: yes' -H 'x-strata-contributor: Your public name'`. A record must beat the released packet and current challenger for that image. The desk retains the current winning packet per photograph, with the contributor’s self-declared name. Each result can be retrieved and replayed independently. This independently checks the output of compute; elapsed work, identity of the machine and research rewards are outside the receipt. This pilot has no payout.

## What grows, and what a collector keeps

For a v1 revision the collection, token ID, dimensions, RGB digest and decoder identity remain fixed. A record commits to the prior revision and all replacement bytes. The contract measures lengths, checks the ML-DSA signature and exposes the previous representations. Independent readers decode the bytes to check actual pixel equality. A compromised or dishonest signing authority could grant a valid signature over a false pixel claim; replay detects it. The reduced size is the size of the current representation. An append-only collection also pays to keep previous versions and their signatures.

A new codec or signature scheme is a proposed new profile. A proposal should supply a domain identifier, readable specification, independently implemented verifier, compatibility vectors, unchanged-art comparisons and a migration path preserving historical readers and signatures. An outside collection can implement the draft and choose its own issuer policy. The current prototype uses one pinned research issuer. Key rotation, production governance, real-world deployment and broader interoperability remain open.

[USGS reference photographs](photos/README.md) · [Proposed NFT profile and exact signed fields](profile/README.md) · [NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [ERC-721](https://eips.ethereum.org/EIPS/eip-721)

## Research key succession

The [continuity experiment](continuity/README.md) follows the existing Channel Islands token through a planned research-key handover. Two keys sign the change, and the successor signs a new measurement of the reference pixels and JPEG preview. Verifiers check a separately pinned root and expected head. The original collection issuer and press right retain their existing authority.
