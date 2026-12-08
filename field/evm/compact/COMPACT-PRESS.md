# The Trenches compact press · catalogue revisions 1, 2 and 3

**Decision under test.** Derive one typed uint256 per NFT from its catalogue ID. Store shared drawings, credited observations, exceptional seeds and reference code once. Keep the transferable trench and resident collections independently selectable. A pairing is part of a particular mint, so its two IDs belong in the Strata 0x Carrier birth record. Scarcity is determined by the published catalogue. Geometry, renderer rights and either collection's custody model can still change before release.

**Archived catalogue 1.** Field checkout `2556352df26187d7cb5cbd0506b310ccd954a73f`. The reference test rebuilds all 4,000 stage plans and 4,000 resident plates from the encoded pages in Node and compares the SVG strings to the field. It also compares all edition objects and resident plate attributes and recipes. The native EVM drawing port, marketplace item, relief/eye-level fidelity and commercial asset clearance are outstanding.

Catalogue 3 reuses catalogue 2’s shape word. The catalogue revision and the ID determine the pigment. Tag 6, key 4 carries the shared pigment program. The compact check replays every catalogue 3 color plan and verifies both archived corpus hashes.

## Word format

Integer bit zero is least significant. Transport a word as exactly 32 big-endian bytes. Version 1 uses separate variants in the two collections. Commit the profile identifier and collection address beside the word to identify its interpretation. Reject unused high bits, invalid IDs and unknown versions. The catalogue verifier rederives the entire word from kind and ID before accepting it. The standalone unpacker validates field widths and basic invariants. Edit decisions, credits and rarity counts never change a birth word.

| Inclusive bits | Both collections |
|---|---|
| 0–7 | Profile version 1 |
| 8 | Kind, 0 trench, 1 resident |
| 9–20 | Catalogue ID, 1 through 4,000 |
| 21–22 | Plan family or resident craft, using the ordered tables below |

| Inclusive bits | Trench |
|---|---|
| 23–36 | Actual shape seed, including alternate seeds |
| 37–38 | Chalk, ironstone, grey marl, ochre shale |
| 39–40 | Inking table, film rack, drying rack, type case |
| 41–43 | Fitting units, 2–6 |
| 44–46, 47–49, 50–52, 53–55 | Four fitting indices in field order, each 0–7 |
| 56–67, 68–79 | Cut width and depth rounded to nearest 1/4096 studio unit |
| 80–92 | Relief height in the same units, room for values above 1 |
| 93–100, 101–108 | First Dun trace vertex (zero-based), number of contiguous vertices. Zero in other families |
| 109–110 | Kenan group in the order area-c, area-f, western-sounding, mound-transect. Zero outside this family |
| 111–113, 114–116 | Chamber opening count, widened slot count |
| 117–255 | Zero |

| Inclusive bits | Resident |
|---|---|
| 23–38 | uint16 plate seed |
| 39–40 | Working habit, ordered assemblage, serial, palimpsest, dialogue |
| 41–255 | Zero |

Four family codes identify Folded traverse, Sounding court, Returned enclosure and Evaluation comb, respectively. Four craft codes identify Vandal, Splicer, Billposter and Captionist. Art traits such as coat silhouette, tool, palette, seams and ink follow the existing craft matrix and plate seed. The detailed reference geometry is reproduced from its procedural seed. Width, depth and relief in the word are quantized descriptors of that geometry.

### Derivation

* Trench family = `((((id−1) × 2389 + 1637) mod 4096) >> 10)`. Read the sparse exception table for shape seed, otherwise use id. Archived catalogue 1 uses 30 substitutions in 120 bytes. Founding study 2 applies the second table of 56 shape replacements (224 bytes) over the first. Two replace earlier substitutions, giving 84 non-default seeds. Select the catalogue version before deriving the word. Both use word layout version 1. Keep the shape, surface and fitting random streams separate. Their published 32-bit mixers use salts 0x7f4a7c15, 0x4c29ec77 and 0x23e21a35. Sequence, wraparound and sampling order are defined by the packaged field code.
* Resident craft = `(id−1) mod 4`. Let `m=(40503×id+137) mod 65536`, `s=m XOR (m >> 7)`. The plate seed is s. Its habit = `((s >> 7) XOR (s >> 11)) & 3`. Set the fitting from the trench's own ID. Dynamic posting can bring any resident.
* For ID 3 the trench is family 2, seed 3, grey marl, drying rack, 3 fitting units, 2 openings and 1 widened cut. Its word is `0x00000000000000000000000000000000000500000c9b60444b9d074001c00601`. The resident with ID 3 has its own word `0x0000000000000000000000000000000000000000000000000000016d4c400701`. These are lookups, independent of whether a mint pairs those two works.
* The 4,000 IDs in each cabinet provide one thousand members of each family/craft. Producing eight thousand distinct words or images makes no commitment about the drop's reveal randomness. Verifiable allocation can be designed separately after the art review.

## Atlas and resolution

Every blob's deployed runtime starts with a single 0x00 STOP. Its payload is `TPA1 | pageIndex:u16 | recordCount:u16 | directory | bodies`. Integers in the file are big-endian. Each 8-byte directory row is `tag:u16 | key:u16 | offset:u16 | length:u16`. Offsets are measured from the T of TPA1. Records form a globally sorted, unique sequence of (tag, key), with contiguous nonempty bodies. Require complete consumption, a page payload ≤24,000 and valid bounded offsets. A reader uses EXTCODECOPY at `1+offset`. A Solidity reader needs only the selected sections. It never evaluates the JavaScript reference on chain.

| Tag / key | Data held once | How art resolves it |
|---|---|---|
| 1 / 0 and 1 | 168 Dun points, two u16 pixel coordinates each (672 bytes), plus UTF-8 source and crop metadata | The word's source span addresses consecutive points. Apply the studio rotation, uniform scale, reflection and relief. The original scan is optional for viewing the source. |
| 2 / 0–2 | 12 Kenan units at 6 bytes each. Two u16 coordinates equal 500 × measured local axis, then two u8 side lengths in metres. A label/metadata record credits the source and lists four groups. Group bytes use a u8 count followed by u8 unit indices. | Use a group's points and rectangular proportions. Doglegs, entrances, depth and magnification are authored. Local plan coordinates are not latitude/longitude. |
| 3 and 4 | Vandal V1 and Captionist C2 study ID, fit, original recipe digest and ordered path roles. Each original outline or mark is independently indexed UTF-8 SVG path data. | Reuse the two fitted silhouettes with their own palette/gesture. Billposter and Splicer draw from the shared parametric plates. |
| 5 / 0 and 1 | Two sorted lists of (editionId, shapeSeed), two u16 values per pair | Key 0 holds the 30 archival exceptions. Founding study 2 first checks key 1, then key 0, then defaults to the ID. |
| 6 / 0–3 | Current field grammar, current resident plate grammar, word codec and package reader/builder as UTF-8 source | These reference implementations and the binary tables reconstruct the current 2D artwork offchain. The two source imports that depend on the sites' modules are bound from in-package ROM by the reader. |

The other two plan families cite the Greater Cursus excavation and Bursledon evaluation. Their observed proportions and findings inform the studio grammars. Nothing in the atlas turns the authored enclosure into a survey polygon or the authored comb into a georeferenced Bursledon plan. Keep the four provenance descriptions, attribution and rights notices with the expression. The measured package reproduces the current plan and resident SVGs. It does not contain the exhibition photographs, high-resolution print history or 3D scene assets.

Proposed manifest payload = `TPM1 | pageCount:u16 | (address:20, EXTCODEHASH:32, payloadLength:u16)*`. The list is ordered. Pin its immutable address and runtime code hash, the native renderer runtime hashes, rights commitment and profile version in the collection configuration/birth commitment. Verify the pointer contract's STOP byte, code hash and exact length before reading. Native-code and manifest digests used in a Strata 0x Carrier commitment use explicitly named Keccak-256 domains. The file-level SHA-256 values reported by the Node check attest to archive payloads and SVGs. RPC recovery should need only collection, chain, token ID, frozen contract code and storage.

## Budget for both cabinets

The art budget is **100,000 decimal bytes in aggregate**, including the complete set of native renderers and any immutable per-edition art data. Fixed code and data stored at multiple addresses count each time. Generating DNA by ID avoids storing 8,000 × 32 = 256,000 word bytes on chain. The initial archive-only pages occupied 42,107 bytes. The later archive-only package occupied 42,581 bytes and reproduced the same corpus. The current package carries all three catalogue revisions. Its two runtimes and manifest budget appear below.

| Item | Bytes |
|---|---:|
| Shared page 0 including STOP | 22,699 |
| Shared page 1 including STOP | 23,699 |
| Total page runtime | **46,398** |
| Two-entry manifest including STOP, format budget | 115 |
| Available for all deployed native drawing/metadata code and any additional immutable lookup data | **53,487** |
| Illustration, two renderer modules filled to the EIP-170 limit, 24,576 bytes each | 49,152 |
| Remaining allowance in that illustration | 4,335 |

Each code/data contract must fit the portable 24,576-byte runtime limit. Budget initcode separately under 49,152 bytes including constructor arguments. Store pages separately from deployment of the executable renderer so aggregate constructor calldata cannot overrun the initcode limit. Source references for [EIP-170](https://eips.ethereum.org/EIPS/eip-170) and [EIP-3860](https://eips.ethereum.org/EIPS/eip-3860).

This measurement includes the full offline procedural references. The native Solidity renderer is an outstanding measured term. Neither the number of native contracts nor their future bytecode sizes are established by this prototype. Count any decoder and base64/metadata logic linked into the collection as renderer bytes exactly once, including immutable patch values and compiler metadata. If holding a registry, helper or lookup table is needed to render, count its attributable immutable bytes. Exclude ERC-721 ownership, pair allocations, changing wall receipts and sponsorship accounts from the immutable art budget and report those separately. Also measure deployment gas, worst-case tokenURI gas, nested Base64 response size, cold reads and gateway limits on any subsequent implementation.

## Solidity implementation and art review

Implement the portable integer drawing kernels in a new version alongside the existing catalogue contract. Keep the field SVGs as goldens. Onchain `tokenURI` must generate the marketplace SVG with ordinary EVM execution. Browsers can optionally use the packaged reference expression. One canonical form can be a studio plan at 480 × 340 viewBox units and another a 256 × 256 resident impression. Each is an SVG and can scale to other display sizes.

For a native port, use a documented fixed-point implementation of the route interpolation, rectangle dimensions, signed coordinate transforms, deterministic random choices and sine/cosine (or an immutable table counted in the budget). Keep each Dun crop and Kenan group, unit identities, chamber counts, entrance orientation, provenance labels and shape exceptions fixed. Quantization of width at 1/4096 is below 0.009 pixels at 67 px per studio unit. It does not bound errors in other operations.

Proposed acceptance procedure for this candidate:

1. Run all 8,000 word/recipe checks and raster-compare native SVGs with current field references at both 256 px and 1024 px. Record maximum, median and worst 20 by shape/edge difference. Inspect original/image/difference side by side. A proposed initial gate at 480 px is ≤0.5 px centerline or boundary displacement and unchanged counts/connectivity for all editions. Artist review resolves anomalies before a candidate is frozen.
2. Review four crafts at realistic marketplace size, source crop extremes, the group with the most openings, long traverse, and the previously confusing pairs 3/2563 and 3003/1467. Verify stencils, openings and buried strata remain recognizable at eye level. Check metadata text against actual rendered selections.
3. Repeat the two-room blind test with five people and the same resident, brief, kit and parent. Target at least four correct matches with an architectural explanation. Keep proposed plans editable until the visual verdict is recorded.
4. Check deployed runtime, pages, manifests and hidden constants against 100,000 bytes. Independently recover an item with network access restricted to the chain RPC and reproduce its birth and successive accepted wall marks. Test archive contracts, permissions, ERC-5192 and the actual marketplace display using the selected custody model.

## Reproduce

Run `node check-press.mjs PATH_TO_FIELD_WEB` next to the two modules. The no-dependency reference tests goldens for #3 and #3003, corrupt word bounds, stable page ordering and directory offsets. It compares each edition and resident against field generation. Each corpus SHA-256 covers four raw 32-byte fields per ID in order: trench word, resident word, trench SVG hash and resident SVG hash.

| Catalogue | Corpus SHA-256 |
| --- | --- |
| 1 · archived | `1d67f02e6a0b3d71b778af76490f62bd74019e77e284cf721cffb325f05bf46d` |
| 2 · prospective founding study | `3057d6ecaa392cc68e4794c69b88878081621effeb86198a7c274be89c0f1dc0` |
| 3 · pigment catalogue | `df2137bc16efea5d0e27125396026e09c9bae0a1ee3413288efbf7b0f649ac70` |

Both are reproducible research releases. A paid mint would require an explicit catalogue and renderer freeze.
