# PQ-02 · Ownership and buyer claims · 0.2

A Trenches token starts life with an active ML-DSA-65 key and a separate recovery commitment. A collection adopting the legacy profile gives existing holders a grace period to enroll and can carry a pre-committed recovery key through the cutoff. An authorized marketplace sale settles ERC-721 ownership and payment immediately. The buyer then claims authority for the token's next delivery. This profile concerns token ownership. A Resident's press right and its controller have their own authorization and ledger. [Reference collection](./OwnershipProfile.sol)

## Enrollment and recovery

| Holder or event | Required authority and resulting state |
| --- | --- |
| Trenches mint | The receiving wallet registers a primary key by proving possession and supplies a distinct recovery commitment. The issuer can mint only to a registered recipient. Mint copies both commitments into the token and makes it active. |
| Legacy enrollment | Before the collection's fixed grace-end block, the holder's wallet records a one-time recovery commitment. The fixture represents an eligible legacy position with that commitment. Its holder can register a primary key and activate during grace using the same recovery commitment. |
| Legacy grace ends | A position still in grace can recover using its original commitment. The deadline ends ordinary transfers for that position and ends late classical enrollment. It leaves the ownership record and the recovery path intact. |
| Recovery | A valid signature from the pre-committed recovery key selects new primary and recovery commitments and sets an inclusive submission deadline. The request consumes a nonce, clears an outstanding delivery permit and pauses delivery. After the configured delay in blocks, a proof from the new primary key activates the pair. During the delay, the current primary or recovery key can cancel. Relayers can submit these proofs. |
| Loss of the classical wallet | A holder with the active primary key can sign a direct safe delivery to a specific recipient. A holder with only the pre-committed recovery key can first replace the key pair and then use direct delivery. Each operation can be relayed. |

The legacy fixture uses a disposable minted token to represent a holder who has already committed recovery. A production migration must authenticate the original owner and token ID, preserve balances and approval semantics on the adopted collection, and account for holders who never pre-committed. This reference supplies no way to recreate a missing commitment after cutoff or recover after losing both keys. A recovery commitment is a digest supplied by the holder. Holders should verify they control its secret before enrollment because the contract checks possession when recovery begins.

## Buyer-claims delivery

The active holder signs the operator, optional exact recipient, last valid block and buyer mode. A standard ERC-721 call also requires the usual authority from the current owner. The permit is single use and may be cancelled or replaced before settlement. A legacy position in its grace period accepts ordinary ERC-721 transfers without a primary-key permit. Each successful transfer clears the outgoing credentials, sets `ownerOf` to the buyer and enters `BuyerClaim`. A subsequent transfer requires the claim or applicable recovery to finish.

| Recipient mode | When the buyer receives the token | How the next authority is established |
| --- | --- | --- |
| `Prebound` (0) | The recipient must already have registered a primary and recovery commitment. The token snapshots that pair during settlement. | A signature from the snapshotted primary key claims the token. Any relayer may submit it. The snapshotted recovery commitment also remains available. |
| `MayEnrollAfterPurchase` (1) | An unregistered recipient may buy. A registered buyer receives the same snapshot as in prebound mode. For an unregistered buyer the token carries any legacy recovery commitment already on record. | An unregistered buyer uses the receiving wallet to register a pair and submit the primary-key claim. An existing recovery commitment must match. Until bootstrap completes, control of the classical receiving wallet matters. A buyer who loses that wallet before registering and has no pre-committed recovery can lose the ability to claim. |

The recipient directory is write-once per address. Recovery changes the pair for the recovered token. Later purchases to that address still snapshot its original directory pair. A holder retiring that pair can register a fresh receiving address for later purchases.

A seller may use an exact recipient or the zero-address wildcard for an open listing. For an open listing, the permit authorizes the chosen operator to deliver to an eligible buyer through the deadline. Price, currency, fees and order terms come from the marketplace order's own signature. A wallet recovering from classical compromise can use a relayed direct delivery with an exact recipient and a signed receiver-data hash. Direct delivery funds no purchase. Collection integrations should show which buyer mode and which terms each signature covers.

## Fixed ownership messages

The contract verifies pure ML-DSA-65 with empty FIPS 204 context over the following **32 raw bytes**. All integers in this expression other than `tag` are `uint256`. Addresses are Solidity `address`. The outer function uses standard ABI encoding with 32-byte slots. [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final)

```text
domain  = keccak256(UTF8("strata.pq02.ownership/0.2"))
message = sha256(abi.encode(domain, uint8(tag), chainId, collectionAddress, owner, tokenId, nonce, payload))
```

An active or recovery commitment is SHA-256 of the 1,952 raw ML-DSA-65 public-key bytes. Each signature is 3,309 raw bytes. The following table specifies `payload` exactly. `H(...)` means `keccak256(abi.encode(...))`. Active and recovery commitments are `bytes32`, block bounds are `uint256`, and `mode` is the `uint8` enum value above. For tag 1, `owner` is the registering wallet, `tokenId = 0` and `nonce = 0`. Other tags use the current ERC-721 owner, the token's ID and its current nonce.

| Tag | Action | Signing key | Payload |
| --- | --- | --- | --- |
| 1 | Register recipient | New primary | `H(active, recovery)` |
| 2 | Authorize marketplace or other ERC-721 delivery | Current primary | `H(operator, to, lastBlock, mode)` |
| 3 | Cancel delivery permit | Current primary | `bytes32(0)` |
| 4 | Claim delivered token | Buyer primary | `H(active, recovery)` |
| 5 | Queue delayed recovery | Pre-committed recovery | `H(nextActive, nextRecovery, lastBlock)` |
| 6 | Cancel pending recovery | Current primary or recovery | `bytes32(0)` |
| 7 | Complete delayed recovery | Proposed primary | `H(nextActive, nextRecovery)` |
| 8 | Deliver directly to a named recipient | Current primary | `H(to, lastBlock, mode, sha256(receiverData))` |

## Reproduce the marketplace test

Use Node with native ML-DSA-65 support (Node 24.8+ with its OpenSSL default provider) and a local Foundry Anvil executable. Run from this directory. Set `ANVIL_BIN` if Anvil is outside your PATH.

```sh
npm ci
npm test
```

The test uses local native ETH, a disposable ERC-721, official Seaport 1.6 deployment bytecode from `@opensea/seaport-js@4.0.7`, and a Seaport Conduit. The seller grants the Conduit ERC-721 approval and signs a standard EIP-712 listing. The buyer pays with `fulfillOrder`. The harness checks the fulfilled order hash, exact seller proceeds, buyer ownership and a call trace with the Conduit's `transferFrom(seller, buyer, tokenId)` calldata. The buyer's separate ML-DSA claim authorizes onward delivery. Public marketplace interfaces, live order books, other venues and public-chain fee economics need separate tests. [Settlement helper](./marketplace/seaport.mjs) · [Seaport interface](https://docs.opensea.io/docs/seaport-interface) · [ERC-721](https://eips.ethereum.org/EIPS/eip-721)

The local EVM uses the 19,533 runtime bytes of the historical Strata verifier at `0xB758993b30a4Ac00dDd45592551a6d35C33388d6` on Robinhood Chain testnet (chain ID 46630). On December 7, 2026 we compared the bundled bytes to the public RPC's `eth_getCode` and the explorer's deployed bytecode. All three yielded Keccak-256 `0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f`. The explorer returned deployment bytecode without source-verification metadata. This identifies the executable used in the test. Production adoption requires its own verifier review, authority review and deployment plan. [Pinned runtime](./marketplace/MLDSA65Verifier.runtime.hex) · [Explorer bytecode](https://explorer.testnet.chain.robinhood.com/api/v2/smart-contracts/0xB758993b30a4Ac00dDd45592551a6d35C33388d6) · [Public RPC](https://robinhood-sepolia-rpc.publicnode.com)

## Historical vectors

The JavaScript model, original interface and wire vector document the 0.1 experiment. Its activation freeze and four raw transcripts belong to that version. Current implementations use the eight messages and profile rules above. [0.1 archive](./historical-0.1.md)

The recorded conformance run includes the local transaction receipt, deployment addresses, compiler version, verified runtime hash and nine scenario groups. To record fresh evidence, run `node marketplace.test.mjs --record` with Anvil available. Each run generates fresh disposable keys. [Recorded conformance](./conformance.json)
