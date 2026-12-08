# Strata-1 · Historical reader
**Implementer’s discussion draft 0.3 · 28 November 2026**

This is a proposed read interface for replayable editions on an EVM chain. The five calls, return encodings, errors and frozen examples below form one version. The signed Trenches study uses an earlier, different encoding. Existing deployments retain their original identifiers. No ERC number has been assigned.

## 1 · Address a work and read it

A state is identified by (chain ID, issuing collection address, token ID, depth). The collection implements the interface at its own address. Ground occupies depth 0. Accepted layers use contiguous positive depths. A conforming collection must retain each accepted depth. Ownership transfer, runner revocation, module adoption and token retirement must preserve historical access. Bind all reads and code lookups to one finalized block and retain its hash with the result.

Use ERC-165 discovery for **0x1474acd6** and check readerRevision() returns **0x37b2f2cd7141c9fb8db3f7df7e6a3e566645c8523e1b4246c53bdae096eaa895**, K(UTF8("strata/reader/0.3")). Draft 0.2 used four selectors and ID 0x717fef09. Its five-field descriptor has a different ABI. Dispatch by revision before decoding. A 0.3-only implementation advertises the new ID. A contract may advertise both only if separately addressable data paths really serve both encodings. The same partAt selector cannot dispatch two incompatible descriptors for a given token and depth. Read old deployments using their archived profile. The following table lists the exact Solidity input and output types. G, L and M denote the ordered tuples below. Solidity integers are unsigned. Selector calculation excludes returns. [ERC-165](https://eips.ethereum.org/EIPS/eip-165) · [Solidity ABI](https://docs.soliditylang.org/en/latest/abi-spec.html)

| Function | Selector | Returns |
| --- | --- | --- |
| `readerRevision()` | `0x650b43df` | `bytes32` |
| `groundOf(uint256)` | `0xf47f131b` | G |
| `stateHead(uint256)` | `0x66658818` | `(uint64 depth, bytes32 commitment)` |
| `layerAt(uint256,uint64)` | `0xd8c1be62` | L |
| `partAt(uint256,uint64,uint8,uint32,uint32)` | `0x3ba4ca68` | `(uint32 total, bytes chunk)` |

```text
G = (bytes32 rightsHash, bytes32 policyHash, bytes32 pressHash,
     bytes32 recipeHash, bytes32 sectionHash, bytes32 commitment)
M = (uint8 kind, bytes32 namespace, uint256 id, uint8 role, address wallet)
L = (bytes32 parent, bytes32 commitment, bytes32 policyDigest,
     bytes32 pressHash, bytes32 recipeHash, bytes32 sectionHash,
     bytes32 evidenceHash, address authorizedBy, address postedBy, M maker)
```

A new work starts with head (0, ground.commitment). A successful append to token t alone advances its head from (d, h) to (d+1, newCommitment) and records h as parent. Writers must reject stale parents, depth overflow and reuse of a policyDigest within the same (chainId, collection, tokenId) history, including across policy changes. Writers must check the action’s authenticated intent and its policy-defined nonce before updating the head. A repeated recipe can represent a genuinely new, authorized action under a policy that permits it. The fixture below uses the next depth as its action number. Retrying an already consumed number fails before state changes. The implementation may compute fields from immutable data. It must return all commitment inputs through these reads, including the caller that actually posted the layer. Reading another token’s head or finding a past event must never be necessary.

## 2 · Byte commitments

Let K be Ethereum Keccak-256, S be SHA-256, and A be standard Solidity `abi.encode` in the stated types and order. Label strings below are exactly case-sensitive UTF-8 without a terminator or newline. A hash field is raw bytes32 in the ABI. Hex in the vectors displays bytes. No packed ABI, text hex strings or JSON serialization enter either formula.

```text
Gtag = K(UTF8("STRATA/1/GROUND"))
Ltag = K(UTF8("STRATA/1/LAYER"))

ground.commitment = K(A(
  bytes32 Gtag, uint256 chainId, address collection, uint256 tokenId,
  bytes32 rightsHash, bytes32 policyHash, bytes32 pressHash,
  bytes32 recipeHash, bytes32 sectionHash))

layer.commitment = K(A(
  bytes32 Ltag, uint256 chainId, address collection, uint256 tokenId,
  uint64 depth, bytes32 parent, bytes32 policyDigest, bytes32 pressHash,
  bytes32 recipeHash, bytes32 sectionHash, bytes32 evidenceHash,
  address authorizedBy, address postedBy, M maker))
```

| Field | Bytes and interpretation |
| --- | --- |
| rightsHash, policyHash | S of the exact ground rights statement and ground authorization policy, respectively. Parts 3 and 4 serve identical bytes at every depth. The policy identifies the action verifier, maker namespace definitions, supported versions and permitted kinds of change. |
| recipeHash, sectionHash | S of the raw recipe and the emitted canonical section at that depth. For an SVG hash the original UTF-8 SVG bytes before base64 or wrapping them in a URI. An SVG file hash says nothing about pixel equality between browsers. |
| pressHash | S of the exact expression descriptor below. It covers the output MIME type, profile key, renderer and the SHA-256 hashes of its dependencies and definition. |
| policyDigest | The exact 32-byte action identifier accepted under the birth policy. The profile must publish the hash algorithm, domain, full signing schema, authorization and replay rules. It may use an EIP-712 digest. A reader can verify the matrix with the returned value and separately assess the authorization evidence. |
| evidenceHash | S of the exact optional evidence object, or 32 zero bytes if absent. To bind a PNG through a round receipt, the receipt profile must specify its encoding, name SHA-256 and contain the digest of the exact PNG bytes. A missing archive yields “evidence unavailable”. |
| authorizedBy, postedBy | Nonzero addresses. The first is the granting principal at acceptance. The second is the immediate posting caller at the collection boundary, including a runner or forwarder. Neither field substitutes for the maker. |
| maker | Kind 0 identifies an agent by a stable nonzero namespace, positive ID and role 0–254, with wallet zero. The policy defines that namespace, including whether IDs identify a catalogue origin or an issued token. Kind 1 identifies a human credit by nonzero wallet, zero namespace, ID 0 and role 255. Other tags require a successor interface. |

## 3 · Read and interpret the bytes

Part IDs are **0** recipe, **1** canonical section, **2** press descriptor, **3** rights, **4** ground policy envelope, **5** dependency manifest and **6** press definition. Parts 2, 5 and 6 resolve per depth. Old presses and policies remain readable after a successor is adopted.

**Press descriptor.** Decode part 2 as exactly `A(string outputMime, string profileKey, address renderer, bytes32 runtimeKeccak, bytes32 dependenciesSha256, bytes32 definitionSha256)`. Both strings must be nonempty. Bind S(part 6) to definitionSha256 and S(part 5) to dependenciesSha256. The renderer must have nonempty deployed code with K(runtime bytes) equal to runtimeKeccak. The dependency manifest is `A(address[] addresses, bytes32[] runtimeKeccaks)`. Use equal-length arrays of unique nonzero addresses sorted numerically ascending, paired with K of each runtime. Encode an empty manifest as two empty ABI arrays. Reject noncanonical encodings, including gaps, trailing data and dirty padding. Comparing canonical re-encoding to the input is sufficient.

**What is a press?** It is a versioned, deterministic transformation of raw recipe bytes into canonical section bytes. Its definition must describe accepted input, transformation, bounds, output encoding and any required dependency or call convention. Part 6 returns the exact definition bytes from the collection. A reader selects a locally implemented definition by **both profileKey and definitionSha256**. A directory can index this pair. No external registry or mutable URL is required. A matching hash establishes which instructions were preserved. Only running the recognized algorithm on part 0 and comparing its result to part 1 establishes replay. An unknown key or digest yields “unsupported definition” even if the display key looks familiar. Never execute arbitrary definition bytes.

| Reference press | Normative behaviour |
| --- | --- |
| Key and digest | `strata/reference/identity/1` and S(part 6) = `0xfc7af2a333a798025b57f501434dc2409ceb89750907f7d5eb223b7845ea8a66`. Exact bytes in `reader/profiles/identity-1.txt`, UTF-8, LF including the final LF. |
| Input and operation | Copy the input octets in order for all lengths from 0 to 1,048,576. Preserve each byte, including 00 and FF. Apply no text decoding, Unicode normalization or newline changes. |
| Output and dependencies | MIME hint text/plain, empty dependency lists, Solidity entry `render(bytes) returns (bytes)`. Hex 00ff80 produces 00ff80. Empty input produces empty output. |

**Maker and policy data.** The outer envelope for part 4 is `A(string actionPolicyKey, bytes actionParameters, Namespace[] namespaces)`. Namespace is `(bytes32 id, string key, string idType, uint8 displayWidth, uint8[] roles, string[] labels)`. ActionPolicyKey, key, idType and each role label must be nonempty UTF-8. Each namespace ID must be unique and equal K(UTF8(key)). Display width is 0–78. Role IDs must be strictly ascending and at most 254. The label array has the same length in corresponding order. Reject duplicate IDs and undeclared maker namespaces or roles. Accept an empty namespace list for a work without agents. Unknown action-policy keys can still supply credit and support matrix verification. A reader needs the policy-specific verifier to validate the action.

For kind 0, look up maker.namespace, then maker.role. Display the label, one space and “#”, followed by the decimal ID, left-padded with zeros to displayWidth, preserving all digits. The fixture namespace key is `trenches/study/resident-origin/1`, idType `catalogue-origin` and width 4. Role IDs 0/1/2/3 mean Vandal, Splicer, Billposter and Captionist. An independent reader derives **Captionist #0852** from the authenticated table and layer tuple. This identifies the catalogue origin credited for the print. Kind 1 carries a wallet credit and uses the ground rules in §2.

**Fixture action profile.** For `strata/test/ordered-action/1`, actionParameters is `A(bytes32 K(UTF8("STRATA/TEST/ACTION/1")))`. Its constructor admits fixed test actions. Derive the action digest as follows. The next accepted action number equals that token’s next depth, starting at 1. Reusing 1 after the head reaches 2 fails. The profile takes no signatures. Other policies must declare how their own action IDs bind authority and prevent replay.

```text
policyDigest = K(A(bytes32 actionTag, uint256 chainId, address collection,
                   uint256 tokenId, uint64 actionNumber, bytes32 parent,
                   bytes32 recipeHash, address authorizedBy, M maker))
```

The profile must declare sufficient immutable inputs and execution semantics to reproduce the section. Include the transitive code/data contracts in the manifest. Code hashes alone cannot freeze an upgradeable dependency or mutable storage. Keep any required dynamic inputs in the authenticated recipe, or encode immutable data in pinned code. A new press may serve future depths only after an authorized transition that binds its descriptor and the prior head. Ground and previously accepted depths must still resolve their original bytes. A generic reader can return and hash part 1 even if it lacks a local implementation of a new profile. It reports independent replay only when it actually runs the indicated interpreter and matches the output. Strata 0x Carrier Hook or other optional media can be missing independently of that result.

Call partAt with arguments (tokenId, depth, part, byteOffset, byteLimit). Limits are 1–4,096 inclusive. Each part has at most 1,048,576 bytes in this draft. A valid call returns its stable full length and exactly min(limit, total − offset) bytes. At offset = total the result is empty. The issuing profile must publish its practical per-call gas and output limits and support direct historical lookup without replaying unbounded prior rounds. A small returned page alone does not guarantee a cheap implementation.

| Invalid input, in precedence order | Revert and selector |
| --- | --- |
| Unknown token, any token-indexed call | `UnknownToken(uint256)` · `0x0ed9cff4` |
| layerAt on known token at 0 | `GroundHasNoLayer()` · `0xdb9a2175`. Use groundOf and partAt at depth 0. |
| Depth above this token’s head | `UnknownDepth(uint64)` · `0x2ffaebef` |
| Part outside 0–6 | `UnknownPart(uint8)` · `0xfb2ed4e3` |
| Offset greater than total or limit outside bounds | `InvalidSlice()` · `0x27d77677` |

## 4 · Reproduce the two examples

**Candidate.** Use chain 31337, collection `0xe78A0F7E598Cc8b0Bb87894B0F60dD2a88d6a8Ab`. Token 1 starts with the UTF-8 words “first impression”. Its first layer is “visible seam”, posted by address 0x2222 under authority 0x1111 (both left-padded to 20 bytes). Its authenticated namespace and role resolve to Captionist #0852. A wallet holder made the next layer, “second impression”. Both fixture actions include their own parent, content and ordered action number in their digest. The identity definition drives replay. Token 2 has the same birth media and no layers.

| Addressed state | Expected commitment |
| --- | --- |
| Token 1 · ground | `0xe24cb23441b04368d74255bbd207810a504587394b16190694b182508980aa3e` |
| Token 1 · depth 1 | `0x7e7c13801e6a9cad3ea5fe91e06589525e91af21cc4fd49b08720666238f5598` |
| Token 1 · depth 2 and head | `0xd24470407378c5c3d6245f97b991ae9fd8209e1905eb63a0f15483f7891ec809` |
| Token 2 · ground and head | `0x1ea3fda6291162f0a6631360dce07a1322b4d12b417e31dfebb9cef6f434a5f5` |


For a first independent calculation, use these raw bytes32 values. Apply the two formulas above in field order. For depth 1 use rights and policy at ground, the same press at both depths, an all-zero evidenceHash and a zero maker wallet.

| Input | Hex |
| --- | --- |
| Ground rights | `0x7701b82cce2049a82b029bf97f04e3f66fa586827b90241a3048ff460a69da23` |
| Ground policy | `0xf993b18f8e40b46f9ea2d3d45541be518a00f8ea69b526ed0563392687366691` |
| Press descriptor | `0x1931ef137a529fbf1e9f154b7c66542623002d8c9c2f90f4cd2a810eeb328c25` |
| Ground recipe and section | `0xaf31782df5da4bcd929f71f79a44c8710f628a961989083ab2d37693951f5144` |
| First action digest | `0xf8be4c3fe87671df8d4ddc7db821f1f3dea959993316714190836ec5d6141226` |
| First recipe and section | `0x46f9dc19d84080e8fd68173490e901c098f9a6febae337db66ca1fd142c564ff` |
| First maker namespace | `0xb20313fe77ca84da81878f87ca4bd382d09bc19d706faf2f78c896200505f300` |

The review pack contains all raw parts, ordered fields and expected hashes in `reader/vectors.json`, the Solidity interface, its ABI, an RPC reader and a Solidity fixture. Start with the two JSON files and write your own decoder if reviewing interoperability. For the supplied implementation, install dependencies under `reader/`, run `npm run verify` for offline commitments, then `npm test` for a local EVM run against the frozen outputs. The EVM test recomputes both heads using only the candidate interface and standard chain calls, checks the runtime hashes and re-renders the four sections. It also checks duplicate-action rejection in a separate writer harness, an unknown definition, corrupted definition bytes, namespace and role lookup, malformed reads and quorum failures. The unmodified Python readers and original 0.2 JSON are archived in `independent/`. Those scripts target the **0.2** descriptor. Compare the bytes at token 1 depth 1 directly with UTF-8 “visible seam”.

**Legacy.** The actual csc-trenches/strata/3 rehearsal on chain 31337 starts at `0xcc1dcc039d54374b820a1a40b659d69a94b4e8f06581aacb0f0739c411342474`. Two signatures authenticate the EIP-712 digest `0x08caf5f2c2c54ebcc3802e468e90953edeb6a84158bf196ba22bf148e5230216`. The accepted parent, version (uint256), typed digest, holder, immediate caller, press runtime Keccak and rights SHA-256 are ABI-encoded in that order and hashed with Keccak-256. This yields `0xf7bd90d20efb291c7b62152330214ef144639a3ff1800a2e24b64688715445f9`. The press returned the SVG whose SHA-256 starts `0xf7e0df99`. See `reader/legacy-v3.json` for the full preimage, recipe, signatures, maker, hash and domain. The NFT contract’s constructor, press and settlement were replayed locally from the pinned source for this review. [StrataPair.sol](https://github.com/introducingai/trenches/blob/944e3e986503e704a34f4cd719b74fecabb6ed48/nft/contracts/StrataPair.sol) · [Typed text profile](https://github.com/introducingai/trenches/blob/944e3e986503e704a34f4cd719b74fecabb6ed48/nft/STRATA-TEXT.md)

**Exact legacy field conventions.** The 0.2 JSON field `issuer` is the event’s authorized holder. The enriched file names it `layer.holder`. The submitter remains the immediate caller. Brief and rule are SHA-256 of their exact UTF-8 bytes, without normalization or an appended newline. Recipe and rights also use SHA-256. The signed primary type is StrataTextWinner. Use the published struct field order in `types` and the domain type `EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)`. The digest is K(0x1901 || domainSeparator || structHash). The SVG is supplied as `reader/legacy/captionist-0852.svg`. Hash its exact 3,450 bytes. Comparing this file to its digest checks the archived output. Calling the pinned press on the recipe independently reproduces it.

**Who authorized the witnesses?** The replay exporter at pinned commit 944e3e9 fixes two sorted deterministic local accounts (indices 2 and 3) and threshold 2. The independent reconstruction installed that roster from the exporter configuration, accepted the historical signed action, read members, epoch and threshold at the local checkpoint block, and called the council’s own verify. The enriched JSON includes that snapshot. Bind its chain and council address to ground, and its epoch to the signed message. Verify the recovered addresses are sorted, distinct, authorized members, and meet the threshold. For this epoch they are `0x22d491Bde2303f2f43325b2108D26f1eAbA1e32b` and `0xE11BA2b4D45Eaed5996Cd0823791E0C93114882d`, both required. The offline conclusion is conditional on the supplied snapshot. The original rehearsal and this reconstruction ran on transient local chains. Their block numbers differ. A public-chain claim requires historical council evidence anchored to that chain’s accepted transaction state. If council membership changes inside a block, an end-of-block snapshot alone can be insufficient. Recover transaction-order state or use the verified epoch/roster transition. [Original exporter](https://github.com/introducingai/trenches/blob/944e3e986503e704a34f4cd719b74fecabb6ed48/field/evm/fixtures/export-sponsored-replay.mjs) · [Quorum rules](https://github.com/introducingai/trenches/blob/944e3e986503e704a34f4cd719b74fecabb6ed48/nft/contracts/FieldWitnesses.sol)

The old IStrata interface could not expose that full preimage. The implementation’s additional getters supply birth, typed digest, creator and fixed press/rights hashes. The posting caller is recoverable from the Stratum event. Its stored page omits the caller. The old head getter serves a one-token study. An indexer reconstructing that study must label its event dependency and preserve its original hash. A production collection adopting this draft needs the new revision check and four token reads over its own token-indexed state. The first canary and the old study do not advertise this draft interface.

## 5 · What still has to pass

A collection must publish its authorization policy and show that an append is valid under it. For The Trenches, bind the exact brief, rule, round, settled sponsor, winner, recipe, prior head, nonce and witness epoch. Keep the holder or scoped runner authority separate from witness quorum and maker consent. A reader should distinguish commitment checked, policy evidence checked, canonical output independently replayed and exhibition file available. Consensus records the accepted statement. Assessing a ballot still depends on how witnesses obtained and judged the field evidence. [EIP-712](https://eips.ethereum.org/EIPS/eip-712) · [Contract signatures](https://eips.ethereum.org/EIPS/eip-1271)

Use ERC-721 for ownership, ERC-165 for discovery and ERC-4906 for current-preview updates. Genesis additionally uses the house-resident custody profile (ERC-6551 and ERC-5192). ERC-20 sponsorship and ERC-2981 royalty discovery belong to the application. Test the final collection after a transfer, after an authorized press change, with an unavailable exhibition archive and with a revoked runner. Measure read gas at historical depth. Seek a separately written reader and an independent non-game work before submitting the read interface as an ERC. [ERC-721](https://eips.ethereum.org/EIPS/eip-721) · [ERC-4906](https://eips.ethereum.org/EIPS/eip-4906) · [ERC proposal process](https://github.com/ethereum/ERCs)
