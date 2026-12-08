# Strata 0x Carrier on Strata
## Resident sound carriers for The Trenches

**Architecture draft 0.2 · 30 November 2026.** Strata 0x Carrier is the cryptographic synesthetic carrier. A Resident’s stereo sound carries a drawing. Plot the left channel against the right to see its line. A Contour Resident carries its body outline. An Assembly Resident carries a line through its apparatus, such as film passing from reel to reel. In the proposed full edition, a second signal carries a section through the Resident’s birth chamber. Listening, plotting and inspecting the file are three ways to encounter one work.

**Trust boundary.** The chain can establish which action an authorized party accepted and which bytes a work committed. A reader must independently reconstruct the expression to establish replay. A council can witness a game result. Its signatures alone cannot establish fair play. This document defines a Trenches application profile for discussion. The historical reader and a small WAV transport vector have been tested. The Resident carrier contracts, founder grammars and complete v4 codec remain proposed.

**Working studies.** [Two founder traces](proof/README.md) exercise lite playback at birth and after practice. [Billposter’s full archival carrier](archive/README.md) binds a witnessed Cut Room result to a Resident Matrix and recovers both complete WAVs from local EVM reads. The experiment uses its own versioned encoding and rehearsal council.

### Source record

| Recovered source | Authority and limits |
|---|---|
| [Strata 0x Carrier layer specification](https://github.com/introducingai/csc/blob/60a28ce/docs/protocol/LAYERS.md) and [v3 WAV specification](https://github.com/introducingai/csc/blob/60a28ce/docs/carrier/CARRIER-WAV-v3.md) | Original package, record and evidence boundaries. Retain the existing decoder for historical files. |
| [Encoder](https://github.com/introducingai/csc/blob/60a28ce/engine/src/carrier.mjs), [trace renderer](https://github.com/introducingai/csc/blob/60a28ce/engine/src/render.mjs), [scope evolution](https://github.com/introducingai/csc/blob/60a28ce/engine/src/scope.mjs) and [CHIMERA profile](https://github.com/introducingai/csc/blob/60a28ce/engine/PROFILE-chimera-graft-1.md) | The renderer selects and normalizes contours. The scope takes every eighth sample and applies the revision-dependent harmonic. The renderer describes itself as reconstructed. Its source identity must not be substituted for an older pinned engine digest. Preserve licence notices and distinguish code permissions from artwork rights. |
| Strata-1 historical reader 0.3, Genesis terms 0.4, lineage-and-carrier study | Reader tuples and parts, house/guest custody distinction, Contour and Assembly grammars. This revision deliberately fixes the chamber row at birth and uses earned practice for the trace. |
| [Pair study](https://github.com/introducingai/trenches/blob/037c0c6/nft/contracts/StrataPair.sol), [custody](https://github.com/introducingai/trenches/blob/037c0c6/nft/contracts/TrenchPair.sol), [exhibition receipts](https://github.com/introducingai/trenches/blob/037c0c6/nft/contracts/WitnessedPrints.sol) | The pair study’s versioned SVG and single head belong to the Trench. The exhibition ledger records a signed digest under a receipt key. Neither implements a Resident carrier history. |

### Work identity and authority

The transferable Trench and the locked Resident have distinct ERC-721 identities. Bind the carrier to the **Resident collection**. Its key is Ethereum Keccak-256 of standard ABI encoding of (uint256 chainId, address residentCollection, uint256 residentTokenId). Ownership, current host and the wallet paying gas never enter that key. The ERC-5192 lock concerns transfer. ERC-6551 describes a token-bound account. Genesis terms 0.4 place a house Resident in its Trench’s account. The wallet-bound guest model instead requires an invitation and acceptance to occupy a host. A collection must disclose its custody profile before mint. Both can use the same carrier reader. [ERC-5192](https://eips.ethereum.org/EIPS/eip-5192) · [ERC-6551](https://eips.ethereum.org/EIPS/eip-6551)

Give each Resident its **own append-only Matrix**. Keep the host’s winning-print history on the Trench. A move, eviction or sale leaves prior Resident states and the birth chamber intact. For a house Resident resolve the current controlling Trench holder, including at execution of a delegated action. For a guest verify Resident authority and active host consent when the action claims participation there. Grants specify the Resident, action kinds, expiry and revocation. Bind the signed intent to chain, verifying contract, token, next depth, parent, action payload and a consumable nonce. Invalidate old controller grants when control changes, including a sell-and-buy-back. Credit the maker separately from the grantor and transaction sender.

At Ground commit lineage, craft, founder identity, grammar version and SHA-256, trace kind, birth Trench collection and token, its immutable geometry commitment, section orientation and station. Derive descendants from the finalized reveal and an immutable catalogue mapping. Keep founder traces or the inputs that reproduce them available. Four 512-point traces take 8,192 raw bytes at two signed 16-bit coordinates per point. The earlier compact catalogue budget excluded this additional data.

### Two expressions, one canonical section

Discover reader 0.3 through ERC-165 ID 0x1474acd6 and verify readerRevision. Read groundOf, stateHead, layerAt and paged partAt at the same finalized block. Depth zero is Ground. At depth d>0 use the commitment returned by layerAt(id,d). stateHead(id) describes the latest depth only. Part 1 is raw bytes. Part 2 declares its MIME and pins the definition and dependencies in parts 6 and 5. This permits audio/wav. The existing single-pair SVG section does not gain this behavior automatically.

**Proposed Resident press key:** trenches/press/carrier-lite/1. Its one canonical section is a 2,092-byte PCM WAV. The NFT can continue displaying its original visual plate via image. The Strata reader and storefront expose the sound and a depth selector separately. Display attribution, generation, chain/collection/token, selected depth, file SHA-256 and evidence status. Offer independent download and an XY scope. Start sound on user interaction.

**Full carrier:** a companion archival expression under its own versioned definition. Pin that definition and input manifest through the Ground policy or another already committed press dependency. Generate the full file only after the selected layer commitment exists. This ordering matters. Putting that commitment inside a file whose hash feeds the very same commitment would require a cryptographic fixed point. The lite section and its recipe exclude the resulting head. The full envelope may bind that head. An optional later receipt may witness the full file hash and reference the earlier depth. Classify full-file replay and a witnessed digest independently. Never authorize a practice from a file’s self-declared hashes.

### Signal and wire contract

The transport vector covers **post-grammar integer sample pairs**. Write the conventional 44-byte little-endian RIFF/WAVE header with a 16-byte PCM fmt chunk, format 1, 2 channels, 48,000 Hz, byte rate 192,000, block align 4, 16 bits, followed by the 2,048-byte data chunk. Interleave L then R, signed int16 little-endian. Require 512 frames and integer coordinates within ±26,214. The 10.67 ms section is one cycle. Loop it for audition. Repeating a cycle in the player leaves downloaded bytes intact.

The proposed full archive uses 12 × 4,096 frames (1.024 seconds and 196,608 PCM bytes before metadata). Keep the 512-frame geometry period, bins 1025+8c, pilot 1825 and complementary stereo spectrum. The 100 chamber samples have a separate presence mask. An absent sample must have level zero. Present zero and absent zero sound alike and require the envelope to distinguish. Pin the sampling origin, axis direction, quantizer, boundary ties and focus column in the geometry definition. A host change may never silently move this section.

For a future full-profile freeze reserve the following 160-byte descriptor. Scalars are little-endian, digest fields are raw bytes in digest order. Left-channel LSBs carry three MSB-first copies in frames 0–3839 under the inherited v3 mechanics.

| Byte range inclusive | Field |
|---|---|
| 0–11 | ASCII TRNCSC04, uint16 version 4, signal byte 1, flags byte 0 |
| 12–15 | uint32 depth. Reject full export above 2^32−1. Never truncate the reader’s uint64. |
| 16–47 | EVM Resident asset key |
| 48–79 | SHA-256 of the exact full encoder definition |
| 80–111 | Resident Ground or layer commitment at the selected depth |
| 112–143 | Content hash of the versioned semantic envelope inputs, excluding itself, PCM digest, CRC and all resulting file hashes |
| 144–159 | uint32 sample rate, frame count, reserved zero and CRC-32 over bytes 0–155 |

A v4 envelope needs an explicitly new schema and parser. V3 expects CHIMERA magic and the 192-byte Solana record. Its signal-analysis routines can serve as regression oracles. A successful legacy whole-file decode is not the acceptance criterion. Freeze chunk ID/order, canonical envelope serialization, numeric representation for uint256, endianness, phase lookup and rounding before issuing full vectors. Carry forward SHA-256 for content bytes and Ethereum Keccak for ABI commitments. Never infer which was used from digest length.

### Practice hooks, evidence and engine generations

Use the last 12 accepted **sound-affecting practices**, in depth order, for the acoustic overlay. Retain every accepted layer in history. Pin whether each action affects sound and its harmonic pair in the adopted practice table. At birth only the scaled base line sounds. The v3 trace bound of 0.7728 depends on a base bounded by 0.78, a scale of 0.76 and 12 terms each bounded by 0.015 per channel. Validate the precondition, reserve quantization headroom, and bound PCM again after adding the row and pilot. Identical frequency pairs reproduce the legacy analytic overlay only within its revision range. Changing floating-point arithmetic to integer math does not establish byte parity.

The integer definition must ship its actual signed sine table, hash, Q scales, accumulator widths, division/rounding and overflow rules, interpolation, closed-curve seam, vertex order and zero-length segment handling. Trace generation, full modulation, PCM conversion, descriptor insertion and RIFF serialization need separate vectors. A grammar or hook upgrade requires a new immutable definition identity, explicit permission in Ground and a committed adoption boundary. Historical replay selects the definition at the queried depth. A mutable renderer address cannot preserve the promise. Keep these rules as a profile until independent implementations demonstrate which interfaces other collections need. An ERC number is unnecessary for Genesis.

Two evidence paths must be distinguished. For a native host stratum, bind host chain, collection, token, depth and commitment and recompute that host history. For an exhibited Meme Surgery winner, bind chain, ledger address, Trench token ID, battle ID, round ID, submission ID and signed mark digest. Recompute the receipt key as Keccak of standard ABI (uint256,bytes32,bytes32,bytes32) in that order and verify receipt(key). Bind Resident maker attribution with a separate authenticated mapping or round record: the exhibition Mark itself contains no Resident ID. Verify layout and archived PNG against their SHA-256 separately. Issue at most one practice credit per eligible result and Resident. A new depth or nonce alone must not permit repeat credit.

### Reader verdicts and release gates

Report four independent results: **record** (current, historical at a verified depth, mismatch, unavailable), **expression** (exact replay, differs, unsupported definition, missing inputs), **authorization** (verified under the policy at acceptance, insufficient evidence, failed), and **exhibition** (witnessed digest, archived file matched, unavailable or mismatch). Report signal-only tolerance separately for analog recordings. A verified Ground-to-depth chain proves recorded ordering. It does not elevate every linked offchain event to fact. “Recorded” requires retrieved bytes. “Replayed” requires running a recognized pinned definition and comparing output.

1. Reproduce the existing v3 fixture with its historical profile and decoder. Compare v4-compatible signal analysis separately from version dispatch.
2. Run the transport vector below. Re-author Graft against his approved leaning silhouette and derive Lobo’s reel-to-reel line from the assembly. Publish their original inputs, output files and scope overlays.
3. Publish the chamber sampler, founder grammars, practice table, complete integer codec and negative vectors. Exercise depths 0, 1, 12 and 13, host transfer, stale grants, duplicate credit, foreign-chain receipt and corrupted single/double descriptor copies.
4. Deploy a local Resident reader and verify lite bytes from contract reads in Solidity, Node and an independent Python reader. Regenerate the full file offchain from the same pinned inputs; measure RPC cost before promising a full-file view.
5. Give Claude only the definition, contract coordinates, fixture hashes and block hash. Require both historical depths to survive a later append and a host change. Publish verification results per browser and chain. These gates precede a public conformance or mint claim.

**Executable calibration.** Run `node verify-lite.mjs`. Repeat the four XY points (−12000,0), (0,12000), (12000,0), (0,−12000) 128 times. Expected SHA-256 of the entire file is `dafc86013ec24770f390f2b3b3cdbb6bb56eb41ee5aeeca7aae792eb9391a052`. Node and Python’s standard WAV writer produced the same length and digest. This checks WAV transport. It does not exercise a founder, contract, chamber or full descriptor.
