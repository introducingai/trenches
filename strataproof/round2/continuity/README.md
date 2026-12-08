# Strata research evidence continuity

This experimental extension lets a verifier follow the keys that attest evidence about a work. A token can retain its image identity while agents propose better encodings, independent readers check the output and an authorized issuer decides which representation to adopt.

The worked example follows token 2001 on local chain 31337. Its subject is the 96 × 72 Channel Islands RGB8 reference published in Round 2, alongside the JPEG preview supplied with it. The underlying photograph is by Laney White, USGS. The complete camera file and its capture provenance are outside this receipt. See the [source attribution](https://www.usgs.gov/media/images/aerial-view-channel-islands).

## What an implementation verifies

| Claim | Responsible party | Evidence |
| --- | --- | --- |
| These are the edition’s accepted pixels | Representation issuer and independent reader | Original signed representation history, pinned reader, dimensions and reconstructed RGB bytes |
| This agent found a smaller encoding | Compute contributor | Candidate packet, comparison cost, decoded pixels and reproducible measurement |
| This key may succeed the previous research key | Outgoing and incoming research keys | Both ML-DSA-65 signatures on the same scoped succession record |
| These reference files survive the handover | Successor research key and independent reader | Signed renewal and SHA-384 recomputation over the actual RGB and JPEG preview bytes |
| A new representation may be adopted or a print issued | Designated representation issuer or press-right controller, respectively | Separate authorization under the applicable policy |

The continuity keys in this example belong to a new research authority. The original representation issuer is authenticated separately under its historical policy. Verifiers opt into this additional evidence history using a separately trusted root key fingerprint and expected latest record digest. The local v1 NFT still enforces its original issuer policy. Generating a fresh pair of keys creates a different research history.

## Replay the photograph

Extract the Round 2 research kit and enter its top-level directory. The published checkpoint contains the demonstration’s root and expected head. A collection integrating this profile would distribute those values through its own authenticated registry. For a particular work, obtain both pins through a channel you already trust. A matching download from the same host alone cannot establish which history the collection recognizes.

Use Node 24.22.3+ and Python 3 with `dilithium-py==1.5.1`. Both commands accept the two pins explicitly. These are the values published for this release.

```sh
ROOT_PIN=d64fc9edae25d1bff9a3d81fbd24ac9a13105d4dc7ff6eed235ef20fabb30198b413634c79486748c0be0655c64bfc18
HEAD_PIN=27abdf779eedb7c02716a9a4cdee5404ea0a347ba3fa142aaba362c363961ec1b120a9c7c40b4b9a633b79b24a55ee72
node continuity/verify.mjs --root "$ROOT_PIN" --head "$HEAD_PIN"
python3 continuity/crosscheck.py --root "$ROOT_PIN" --head "$HEAD_PIN" --self-test
```

The release follows three records in order. The root signs the opening record, both keys sign the succession, and the successor signs the renewal. Replay starts at the trusted root and must finish at the expected head. This lets a reader detect an older, correctly signed prefix presented as the current history. A reader needs an external source of current checkpoints to resolve competing histories or learn about later updates.

## Record encoding

The profile identifier is `strata.still.continuity.v1`. Each claim uses the following field order. Values are ASCII, each followed by one LF, including the last field. Empty optional fields contribute one LF. Identifiers for the chain and token use canonical unsigned decimal strings. Digests use lowercase hex. The signature suite is ML-DSA-65 with empty FIPS context, signing the 48-byte SHA-384 digest of this encoding.

```text
profile, action, suite, chainId, collection, tokenId, legacyHead,
pixelSha256, width, height, seq, epoch, parent, signer, successor,
rgbSha384, jpegSha384, evidenceSha384
```

Key fingerprints are SHA-384 of the 1,952 raw public-key bytes. The opening parent is 48 zero bytes encoded as hex. At rotation the next key countersigns the exact claim signed by the old key, and the epoch increases by one. Every action must extend the preceding claim, advance the sequence by one, preserve the work identity and use the current key. The profile rejects unknown suites and reuse of a retired key.

The renewal independently hashes the actual RGB bytes and the corresponding JPEG preview. It also hashes the historical representation claims and signatures, followed by the earlier continuity claims and signatures in order. Each component is length-prefixed with a four-byte unsigned big-endian length. The digest starts with the framed ASCII domain `strata.still.signed-evidence.v1`. Each legacy entry is a frame of the concatenated frames for `legacy`, the raw public key, original ABI claim bytes and signature. Each continuity entry is a frame of the concatenated frames for `continuity`, the original claim bytes, and each signer's raw key and signature in signing order.

## Scope of the draft NFT profile

A Strata collection can use a common identity and authorization model across media. Each media profile must say what a verifier reproduces. For a scanned print or photograph it may be the exact archival file or a specified RGB pixel array. For moving images it may be ordered frames with declared timing. A file digest answers a different question from pixel or frame equality. The signed work record should identify the chosen rule and the reader needed to apply it.

The implemented handover uses one signature suite. A future suite migration needs a versioned verification policy, a cross-suite transition that both implementations understand, and preserved access to the old verifier and original media. A deployed collection would also need an authenticated checkpoint registry and a recovery policy for a lost or compromised key. The original ERC-721 and Strata press-right interfaces retain their existing transfer and mint rules.

Current standards relevant to this experiment include [NIST FIPS 204 for ML-DSA](https://csrc.nist.gov/pubs/fips/204/final), [NIST’s guidance on crypto agility](https://csrc.nist.gov/pubs/cswp/39/upd1/considerations-for-achieving-crypto-agility/final), and [ERC-721](https://eips.ethereum.org/EIPS/eip-721). The draft is a Strata research profile.

## Replay the compute improvement

The kit includes three unsigned SSP1 candidate packets and the encoder that produced them. It changes row filters and DEFLATE block boundaries. The existing reader and reference pixels are unchanged. The candidates use 30,095 bytes in total, compared with 30,112 bytes for the earlier studio challengers. Byte-for-byte reproduction was tested with zlib 1.3.2.

```sh
python3 continuity/compute/refine.py --out /tmp/strata-photo-replay
node codec/verify.mjs /tmp/strata-photo-replay
node profile/verify.mjs --candidate 2001 /tmp/strata-photo-replay/channel-islands.ssp
```

The search changes storage cost by 9 bytes for Channel Islands, 4 for Brallier and 4 for Foredune. Each candidate is evaluated against the signed representation under the existing adoption rules. A new issuer signature would be required to adopt one. The public records and compute measurements can be compared independently of the research-key handover.
