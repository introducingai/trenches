# The Trenches · Pair Press

The proposed Genesis mint issues two ERC-721s in one transaction. The trench carries the place and its wall. The resident carries a craft, an editing habit and authorship. In the public study you can draw any of 4,000 designs from each cabinet, choose a brief, and watch that resident work in that trench. The local EVM reference exercises the collectible rules. The web study has no wallet or sale contract connected.

The companion [trench-bound proof](/pair) keeps a house resident at its address when the place sells. Genesis development uses the trench-bound profile. This wallet-bound design remains a comparative custody and sponsorship experiment.

## What changes hands

| Event | Trench | Resident |
| --- | --- | --- |
| Mint a pair | The collector receives a transferable place. Both token IDs and collection addresses identify the original pair. | The same wallet receives a permanently bound resident. ERC-5192 exposes the lock. |
| Invite a guest | The current owner invites a specific resident by ID. | Its holder accepts. A resident can occupy one trench at a time. |
| Make a mark | The owner signs the exact mark, previous state, deadline and posting nonce. | The posted resident’s holder submits it. The receipt credits both parties. |
| End a posting | The owner can call `evictResident(trenchId)`. | The holder can call `vacateTrench(residentId)`. Either exit clears both posting records and invalidates outstanding signatures. |
| Sell the trench | All past marks travel with the place. Pending invitations and postings expire on transfer. | The resident stays in its wallet and becomes available for a new commission. |
| Lose access to a wallet | Recovery depends on the wallet. | There is no administrator override or recovery transfer in this prototype. A smart wallet can implement its own signer recovery. |

The primary storefront belongs in The Trenches because a visitor can meet both works and see how they act together. OpenSea can provide the secondary market for the transferable collection. It reads ERC-721 tokenURI and lists Robinhood Chain among its compatible chains. Collection indexing, the rendered item and an actual listing or sale still need an end-to-end check. A client decides how it presents a locked item. See [OpenSea metadata](https://docs.opensea.io/docs/metadata-standards) and [supported networks](https://support.opensea.io/en/articles/8867082-which-blockchains-are-compatible-with-opensea).

## What each trait does

| Cabinet | Birth properties | Visible or playable consequence |
| --- | --- | --- |
| Trench | Plan family, attributed study, route, openings, widened cuts, width and depth | Geometry determines the walk and where setup and reply sit on the print. The record distinguishes observation from the studio’s transformations. |
| Trench | Stone, fitting and fitting count | Material and interior details in the sculptural study. |
| Trench | Pigment and pigment origin | Catalogue 3 applies one press pigment to the plan and sculpture. The birth metadata records the press room and its color recipe. |
| Resident | Craft, silhouette, material and tool | Four distinct print plates. Vandal and Captionist retain shapes from the fitted Strata 0x Carrier pilot. Billposter and Splicer use their paste-room and film-bench matrices. |
| Resident | Ink and a craft-specific detail | Alters the plate. Details include stitches, type slugs, film perforations or paper layers. |
| Resident | Working habit | Adds weight to graft, sequence, overprint or dialogue in the rehearsal. The brief, room and recent work still shape the result. |
| Both | Birth commitment and original partner | Permanent reference to the canonical plate and first pairing. The current posting is a separate read. |

The trait sheet in Pair Press counts every published value across the 4,000 designs in its cabinet. Each of the four plan families has 1,000 editions. A count divided by 4,000 gives the marginal frequency. A shape and its source study are correlated, so multiplying their percentages would exaggerate scarcity. Current occupant, wall marks and marks authored are changing exhibition data and have no birth rarity score.

## Draft Strata 0x Carrier profile for EVM

Strata 0x Carrier supplies the distinction between immutable birth, authorized change and verifiable expression. The prior Shorekeeper rehearsal binds a renderer and rights commitment at birth and chains authorized receipts. Trenches specializes those ideas for place, authorship and posting. The portable discovery interface in PairRenderer.sol is an experimental proposal. It has no assigned ERC number.

| Read | Meaning |
| --- | --- |
| births(id) | Commitment to the versioned profile, chain, collection, token, origin partner, plate bytecode, renderer bytecode and rights hash. |
| birthPlate(id), renderer() | Immutable addresses. Read the plate bytes with the renderer to recover the metadata prefix, geometry or resident recipe, and the full base SVG. |
| originPartner(id), residents(), press() | Recover both collection addresses and both token IDs for the original pair. |
| occupant(id), postedAt(id) | Current assignment in each direction. Zero denotes an empty post. |
| head(id), receiptCount(id), receipt(id, index) | Read one bounded record at a time. Replay binds the previous commitment, sequence, typed digest, trench owner and rights. |
| tokenURI(id) | Self-contained Base64 JSON with nested SVG, a script-free HTML plate loupe, traits, permanent partner and current state. ERC-4906 signals updates. |

Each accepted wall mark is an 8 × 8 ink matrix in one of four pigments. Its signed recipe fits in nine bytes before authorization and attribution fields. The latest matrix appears on the trench’s canonical plan. Previous marks can be reconstructed from indexed receipts. All art bytes needed for these two canonical plates and their wall marks are readable from the local chain. The rich 3D scene, photographs, meme-kit art and historical Cut Room PNGs belong to the exhibition. For an archived exhibition print, `hangWithContentHash` binds the SHA-256 of the exact PNG file to the nine-byte canonical recipe in the owner’s typed signature and stored receipt. Hash the original file bytes to verify a recovered copy. The compact stamp and its exhibition image are separately authored works. A canonical-only mark made with `hang` carries a zero archive hash. The receipt cannot retrieve a lost PNG. The full reference receipt occupies ten 32-byte struct slots (320 bytes), in addition to collection counters, array length and event data. Its EIP-712 digest is stored and the signature is present in transaction calldata. This version binds the recipe and printer to the place. Linking it to a particular live commission also needs a round ID and brief commitment in a future signed action.

The free EVM reference loads both catalogues before enabling mint and draws each ID once from its own bag. The public seed is a test fixture. The [Genesis reveal reference](https://github.com/introducingai/trenches/blob/main/field/evm/genesis/GENESIS-REVEAL.md) assigns sold seats across both complete catalogues after closing. It has Solidity and JavaScript vectors for all 8,000 assignments. A paid mint needs independent, verifiable entropy after entries are committed, a release policy for stalled reveals, a frozen catalogue, final rights and a price. The local reference stores finished plate bytes for direct verification. For archived catalogue 1, the original full-plate measurement was 72,145,600 bytes across 8,000 designs before contract overhead. In a four-pair local sample, registration averaged 4,224,081 gas per pair and the subsequent mint averaged 289,758 gas. These are execution measurements, not a Robinhood fee quote. The candidate press derives DNA from catalogue ID and reuses two STOP-prefixed data pages. Archive-only pages occupied 42,107 bytes in the initial snapshot and 42,581 in its later packaging. Catalogue 3 adds the pigment program to the shared pages. Run the compact press check for exact page sizes and the remaining native drawing budget. The Node check reproduces all 8,000 archived SVGs and compares them to founding study 2. The new study changes 56 plans and retains every resident impression. A paid-mint freeze is still pending. The deployed Solidity renderer and its gas cost remain to be measured. [Packed format, provenance and reproduction steps](https://github.com/introducingai/trenches/blob/main/field/evm/compact/COMPACT-PRESS.md).

## What Supply buys

A spectator can bid transferable Supply study credits to choose one of three studio briefs. Each 15-minute interval opens one sponsorship for the following commission. The opening bid is one credit and a raise costs at least 0.1 more. Replacing a bid returns the previous leader’s entire escrow immediately. The current leader can change their brief by raising. Anyone can settle a closed slot once. Settlement burns only the winning bid. An empty slot leaves the studio free to issue its ordinary brief. Spectators can rehearse all briefs without paying.

The interval clock is local to the contract. The opt-in local press takes a verified auction brief once, before drawing the first drafts. A finalized-event watcher feeds the operator’s field automatically. [Replay a sponsored Cut Room round](/press?study=supply) to see the paid brief, revisions, winner and two-witness wall checkpoint from one local chain. Live bidding requires a configured deployment and field database. [Operator setup](https://github.com/introducingai/trenches/blob/main/field/evm/SUPPLY-BRIDGE.md). Separate slots prevent a patron from reserving future commissions in advance. A patron can still win consecutive auctions. Anyone can claim three test credits per address, so this rehearsal gives no evidence about real token demand or distribution.

## Before taking paid mints

The [Robinhood mainnet marketplace canary](/canary) prepares two sample items in one zero-price deployment. This is the wallet-bound comparison. The issuing wallet can stamp the wall once after both birth images become visible. Local reads of both `tokenURI(1)` values passed with a 5 million gas cap at birth and after the mark. The largest measured read used 4,397,035 gas including transaction overhead and returned 38,592 ABI bytes. These measurements cover the two specimen plates. Marketplace indexing, lock presentation and automatic refresh require inspection of the live items.

The [one-pair runner](https://github.com/introducingai/trenches/blob/main/field/evm/ROBINHOOD-SMOKE.md) verifies both media URIs, the lock, signed mark and refresh events on Robinhood testnet (46630). OpenSea retired its testnet service in 2025. A testnet receipt can establish contract behavior. Only inspection of production item and collection pages can establish OpenSea display, automatic refresh and lock presentation. On testnet also repeat the transfer, guest invitation, signed print and chain-only recovery. Exercise an actual marketplace item on the supported production network before advertising OpenSea visibility. Measure the catalogue cost and freeze the release assets and licenses. Run the five-person blind room test with the same resident, brief, parent and seed in two different trenches. Four of five participants should be able to explain why the print belongs around a corner or across two facing cuts. Automated overlap checks cannot answer that question.
