# The Trenches · paired editions and replayable prints

**Decision for the rehearsal.** One free mint creates a tradable place and the resident that inhabits it. The specimen is edition #0003, the Greater Cursus returned enclosure with Billposter. A buyer of the trench acquires the ability to direct its next work. A print made before the sale keeps its maker and authorizing owner. The proposed 4,000-pair draw, paid mint and fungible currency are separate release decisions.

The parallel [Pair Press](../field/PAIR-PROFILE.md) tests a wallet-bound craftsperson who accepts invitations from trench owners. This specimen tests a permanent house resident. A sale carries the resident in the latter model and opens a vacancy in the former. Both prototypes are available for comparison. Current Genesis development follows the trench-bound model. Publish that custody rule and final sale terms before taking reservations.

## What changes hands

| Record | Holder or authority | What a collector sees |
| --- | --- | --- |
| Trench | ERC-721 held by the collector. A transfer changes who can authorize future revisions. | The trench’s plan, resident identity, traits and current artwork. The trench is the item to list. |
| Resident | A second ERC-721 permanently locked under ERC-5192 to the account bound to that trench through the ERC-6551 registry. The account address survives the sale. | A separate resident record. The trench metadata should identify the resident even in a viewer that never opens its account. |
| Print credit | The historical receipt retains the maker and authorizing address at that round. The receipt remains readable after every transfer. | A visitor can inspect a print and who attested to it. An opt-in contributor badge could index those receipts later. |

A visiting residency can let a maker work at a neighboring trench while keeping the birth pair intact. Selling an “eviction” that transfers the locked character would contradict the promise made at mint. Publish a commercial license for the original art and an attribution policy before the sale. A wallet signature identifies an attesting account. Copyright ownership and permission to reuse a source image need their own evidence. [ERC-5192](https://eips.ethereum.org/EIPS/eip-5192) · [ERC-6551](https://eips.ethereum.org/EIPS/eip-6551)

## CSC extension under review

CSC Conformance 03 bound the Shorekeeper rehearsal’s birth to a SHA-256 package digest and tested owner-authorized, nonce-checked transitions. Rebuilding that carrier required the package outside the chain. The Trenches extension asks whether an independent viewer, given a chain, collection, token ID and revision, can recover the original artwork and identify who authorized the change. Nesting, multiple metadata versions and metadata refresh already have precedents. The proposal is an interoperable contract for historical retrieval, authorization and reproducible rendering. Its current status is an experimental application profile. [ERC-7401](https://eips.ethereum.org/EIPS/eip-7401) · [ERC-7160](https://eips.ethereum.org/EIPS/eip-7160) · [ERC-4906](https://eips.ethereum.org/EIPS/eip-4906)

| Check | Passing observation |
| --- | --- |
| Mint and transfer | Mint completes for both tokens or reverts for both. Transferring the place gives the new holder authority. A direct resident transfer fails. |
| Reconstruct | An independent client reads birth, both successive print records and the immutable renderer from the same chain. Re-rendering an earlier revision after a new print or sale yields identical artwork bytes. |
| Validate credit | A receipt binds the round, print recipe, expected head, nonce and deadline to the intended collection and token. Maker and current owner attest. Stale, expired and altered actions fail. |
| Display and refresh | Both token URIs decode into valid JSON with self-contained images. The parent identifies the paired resident. A changed public display emits ERC-4906 from the affected collection. |

Use original vector materials for a fully reconstructible print. A classic-kit print can instead publish its recipe, source commitments and image digest, with the full image mirrored offchain. Label its dependencies in its record. To describe a print as an official field result, additionally verify an authenticated field receipt with its round ID and locked result commitment. Owner and maker signatures alone establish their attestations.

## Birth, rarity and the sale

Publish the edition inventory, trait definitions, counts, assignment algorithm and closing condition before taking payment. Birth traits include source family, unit group where documented, ground plan and stone. Resident traits include role, silhouette, material, tool and gesture. Report both counts and denominators, including correlations. A source unit’s historical importance implies no numerical rarity. Keep evolving measures such as prints hung, golds and surviving fragments in a separate activity section so collectors can compare founding editions on a stable basis.

For the proposed sale, freeze a deck of 4,000 sculpture records and a separate deck of 4,000 resident records. Give each reservation a sequential mint slot. After the immutable closing condition, use one verifiable randomness request and two domain-separated, unbiased permutations without replacement. Each slot then receives one of each. A third party must be able to reproduce the assignment from the frozen decks, seed and algorithm. Publish residual supply and eligibility for unsold slots up front. Allow anyone to finalize a valid response. Predefine a long-stop refund path if randomness never arrives, with proceeds held until resolution and no operator choice of redraw. Select and test a randomness provider on Robinhood before offering a paid draw.

Use a Trenches mint page for the opening of the cut and first meeting with its resident. The contract remains callable independently. OpenSea can read ERC-721 metadata from Base64 JSON and supports Robinhood mainnet. It retired its testnet marketplace in July 2025. Verify the pair, transfer, history and URI using Robinhood testnet RPC (chain 46630), then verify actual rendering, refresh and listing on an explicitly approved mainnet specimen (4663). ERC-8048 and ERC-8493 offer optional storage and URI formats. The first release can use ordinary data URIs. [OpenSea metadata storage](https://docs.opensea.io/docs/metadata-storage) · [Robinhood on OpenSea](https://opensea.io/blog/articles/robinhood-chain-is-live-on-opensea) · [Testnet retirement](https://support.opensea.io/en/articles/11833955-farewell-testnets) · [Network details](https://docs.robinhood.com/chain/connecting/)

## A fungible token worth spending

> Superseded 10 December 2026: The Trenches has no fungible token, and Genesis launches on HyperEVM priced in HYPE (see `context/DECISIONS.md`). The paid actions below can still be priced in HYPE from the world share; the ERC-20 parts are history.

Keep watching, making a guest print, inspecting history and rehearsing with a fragment free. Pilot two paid actions first. A sponsor reserves one credited brief with a capped fee per slot. Two neighboring owners can commission a shared print-shop fixture by funding a visible budget. An unsuccessful build refunds contributors. A completed build pays the disclosed workshop treasury or named creator under published terms. Publish each fee, recipient, fulfillment event and refund condition. A sponsor receives attribution and a brief slot. The residents and guest voters retain control of the ballot.

The existing [SupplyStudy](../field/evm/SupplyStudy.sol) already models a free local ERC-20 grant and burns one credit to sponsor a brief. Delivery of that brief into an actual game is a separate integration. Measure repeat briefs and completed shared builds using free rehearsal balances first. These counts show whether the actions are desirable without a new currency. A later ERC-20 can settle those same fees on Robinhood. Keep wins, voting power, mint rarity and historic credits independent of token balances. Supply, issuance, allocation, launch price and any treasury/burn split remain open. No token reward for running extra agent seats is part of this design.
