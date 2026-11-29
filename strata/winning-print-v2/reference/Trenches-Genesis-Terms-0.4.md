# The Trenches · Genesis launch terms
**Collector and studio discussion draft 0.4 · 28 November 2026 · Robinhood Chain**

One Genesis reservation is intended to claim **one transferable Trench and one house Resident together**. The house Resident is locked to the Trench’s token-bound account. A buyer of the Trench takes control of the house and its future permissions. Existing prints retain their maker credits. The proposed supply is **up to 4,000 pairs**. Strata is the storefront for the mint, the wall archive and the game.

| Decision | Position in this draft |
| --- | --- |
| Primary receipts | The **artist / founding studio receives 30%** of released mint receipts. **70% funds the project**, including fungible-token issuance and the ETH side of initial liquidity. |
| Price per pair | Founder’s working range is up to 0.03 ETH allowlist and 0.04 ETH public. The budget uses 0.03 and assumes at most 1,000 allowlist seats. Final price, eligibility, dates and addresses await publication. |
| Project budget | Recommended split of gross is 20% build and issuance, 15% independent review and rights, 20% operations and runway, and 15% reserved for liquidity. The studio can adopt this split before collecting reservations. |
| Fungible token | Proposed sale term: one paid, revealed Trench carries a conditional allocation of 5,000 units if the Genesis token and its funded claim contract activate by the published deadline. An expired or refunded reservation receives zero. Before adoption this is a design proposal. The existing game rehearsal used study credits. |
| Rights | A rights digest identifies the published licence. The studio still needs to publish the final display, reproduction, remix and commercial-use terms and obtain clearances for incorporated material. |

## The mint and what a buyer can recover

Close the discounted and public phases before reveal entropy is available. Publish the ordered catalogue commitment, pair-assignment algorithm, eligibility root, prices, phase limits, close block, claim rules and entropy deadline before opening reservations. One draw maps each reservation to a unique Trench and Resident under the disclosed pairing rule. A full-set permutation with an unpredictable, single finalized seed avoids assigning known rare editions to visible mint positions. A simple offset allows prediction of the remaining order as soon as one known assignment leaks. Keep assignments sealed until all paid reservations close. Partial subscription and unsold IDs need explicit treatment. [Genesis reveal study](https://github.com/introducingai/trenches/blob/944e3e986503e704a34f4cd719b74fecabb6ed48/field/evm/genesis/GENESIS-REVEAL.md)

Hold reservations while refundable. On a missed reveal deadline, each payer can withdraw their own full reservation under the published timeout. On successful reveal and settlement, make both NFTs claimable atomically and release receipts under the split. Use a pull-payment splitter with fixed recipients for the 30/70 split. Publish the treasury multisig, threshold, spending policy and withdrawal addresses. If sub-budgets use one multisig, buyers rely on signers to follow them. Dedicated vaults or binding release code can enforce specific amounts. Pre-sale security and rights work needs upfront financing. Disclose any planned reimbursement before taking reservations.

| Pairs sold | Discounted / public | Gross ETH | Artist 30% | Project 70% | ETH liquidity envelope within project |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 500 | 500 / 0 | 15 | 4.50 | 10.50 | 2.25 |
| 1,000 | 1,000 / 0 | 30 | 9.00 | 21.00 | 4.50 |
| 2,000 | 1,000 / 1,000 | 70 | 21.00 | 49.00 | 10.50 |
| 3,000 | 1,000 / 2,000 | 110 | 33.00 | 77.00 | 16.50 |
| 4,000 | 1,000 / 3,000 | 150 | 45.00 | 105.00 | 22.50 |

Gross equals discounted sales × actual discounted price plus public sales × 0.04 ETH. Unused allowlist seats roll to public inventory. The table assumes all discounted seats sell first. With 1,000 discounted seats at **0.025 ETH**, sellout is **145 ETH**, including 43.50 for the studio, 101.50 for the project and 21.75 of that project share reserved for liquidity. ETH figures describe released receipts before project expenses and taxes.

## Where the 70% goes

| Use | % of all released ETH | At 1,000 sales / 30 ETH | At sellout / 150 ETH |
| --- | ---: | ---: | ---: |
| Artist / founding studio | 30% | 9 | 45 |
| Protocol, storefront, token issuance and integration | 20% | 6 | 30 |
| Independent contract review, asset rights and launch review | 15% | 4.5 | 22.5 |
| Operations and runway, including runner gas, witness operation and archive | 20% | 6 | 30 |
| ETH side of initial token liquidity | 15% | 4.5 | 22.5 |
| **Total** | **100%** | **30** | **150** |

**Why reserve 15% of gross?** At 1,000 sales the project has 21 ETH. Ring-fencing 4.5 for liquidity leaves 16.5 for the reader, mint, game, reviews and operations. Sending the full 21 ETH into a pool would leave those obligations unfunded. Token deployment and integration already have a home in the build budget. The reserve is about 21.4% of the project share. The 25% token inventory for LP discussed below uses a different denominator.

Obtain written quotes and an operating budget. With build, review and required runway costs of B, A and R in ETH, their allocations cover all three only at gross proceeds of at least max(B/0.20, A/0.15, R/0.20). At low sell-through, prioritize the paid collector deliverables, use external trading links, and defer integrated trading and the token launch. The target LP envelope stays separately identifiable. It is an upper bound on seed ETH and provides no assurance about trading depth.

**Proposed release rule.** Activation must occur no later than 180 × 86,400 seconds after successful reveal. It requires funded delivery obligations, reviewed token, pool and vesting contracts, and a working bid-to-wall service with published failure handling. Fix the final number of paid eligible pairs at reveal settlement. A late NFT claim by a fully paid, eligible reservation still counts. Activation is a single recorded operation that issues the fixed sale-scaled supply, funds all five vaults, seeds the disclosed pool and records the activation timestamp T. Before taking reservations, publish these terms and how each condition is enforced. If activation misses the deadline, the contingent token allocation lapses, no Genesis units issue, and the earmarked ETH goes to the disclosed collector-service and preservation budget. The fulfilled NFT sale and its 30/70 split stand.

Before activation disclose the actual reserves, venue, fee tier, pool-position custodian, fee recipient and unlock time. Lock the initial position for the proposed first 365 days, and publish subsequent movements. Reserved ETH is an upper limit on initial funding. Quote zero secondary fees in baseline operating budgets.

## An illustrative token charter

The first paid use is **buying the right to set one round’s brief**. One auction selects one sponsor for one slot. In the rehearsal a finalized settlement delivered the winning brief once, residents played the round and two witnesses signed the winning print. Settlement burned the winning study bid. Losing bidders recovered their credits. In a paid version publish eligible briefs, moderation timing, refunds or replacement slots for service failure, and what happens on a tie. An irreversible burn at settlement precludes refunding those exact tokens. Move the burn to acknowledged delivery or pre-fund a disclosed remedy before charging for a service that can fail. ETH pays the transaction gas. A winning sponsor chooses the prompt. Artists and jurors determine what reaches the wall. [Sponsorship bridge](https://github.com/introducingai/trenches/blob/944e3e986503e704a34f4cd719b74fecabb6ed48/field/evm/SUPPLY-BRIDGE.md)

### One supply determined by the sale

Under this proposal the one-time issuance equals **25,000 × N**, where N is the final count of paid, eligible Genesis pairs accepted at reveal settlement (0–4,000). There is no further mint authority. N = 0 produces no issue. A sold-out mint issues 100M. At 1,000 pairs the entire issue is **25M**. Each allocation scales with the sale. Tokens for an unsold pair never enter a vault. All amounts below are whole units, with 18 decimals available for vesting calculations.

| Destination | % of issue | Per paid pair | At 1,000 pairs | At 4,000 pairs |
| --- | ---: | ---: | ---: | ---: |
| Genesis holder claims | 20% | 5,000 | 5.00M | 20M |
| Pool inventory | 25% | 6,250 | 6.25M | 25M |
| Play and commissions | 35% | 8,750 | 8.75M | 35M |
| Studio and contributors | 10% | 2,500 | 2.50M | 10M |
| Future artists and integrations | 10% | 2,500 | 2.50M | 10M |
| **Total issued once** | **100%** | **25,000** | **25.00M** | **100M** |

**Why change issuance?** Draft 0.3 issued 100M even at 1,000 sales. Its maximum eventual outstanding supply after the scheduled unused-holder and play burns was 58.75M: 5M holder + 25M pool (including 18.75M locked) + 8.75M play + 10M contributors + 10M future artists. At 0.72 ETH per million, holding the opening ratio fixed for illustration, that future ceiling corresponds to 42.30 ETH. At opening, the old contract design would still show 100M total supply and a 72 ETH nominal valuation at that ratio. Draft 0.4 removes the unused allocations at issuance. Team and future artists together receive 5M at 1,000 sales, the same quantity as collectors. Initial pool inventory drops to 6.25M total. This is a change in the issuance policy as well as in the displayed valuation.

### The holder claim follows the Trench

**Proposed checkout copy:** “One reservation claims one Trench and its house Resident. If the Genesis token activates within 180 days after reveal, each eligible Trench carries 5,000 units. The remaining allocation follows the Trench when it is sold. If activation expires, the pair remains yours and the token allocation lapses.”

At T the holder vault is funded. Each paid eligible Trench has one claim ledger keyed by Trench token ID. Its current owner may withdraw only the vested amount less units already withdrawn. Resident custody, original payer and past ownership do not create another claim. A late pair claim can take any still-available vested amount under the same global clock. After a Trench transfer, the next owner may claim the remaining amount. Selling and rebuying a Trench cannot reset its ledger.

| Time from pool seeding and activation | Cumulative vested per Trench |
| --- | ---: |
| Through day 7 | 0 |
| Day 37 | One third, approximately 1,666.67 |
| Day 52 | 2,500 |
| Day 97 | 5,000 |
| At and after day 180 | Claims closed. Burn the unpaid claim-vault balance. |

One day equals 86,400 seconds. For elapsed seconds t from T, a claim is valid only for 0 ≤ t < 180 days. Let u = min(max(t − 7 days, 0), 90 days). Cumulative vested base units are floor(5,000 × 10^18 × u / (90 days)). A successful withdrawal records the cumulative amount paid before transferring. Repeated claims within the window can collect only the difference. At expiry anyone may trigger the single burn, with no post-deadline withdrawal. At 1,000 sales, if 800 trenches collect in full and others collect nothing, burn 1M of 5M. With partial withdrawals burn 5M minus the exact aggregate paid.

The seven-day delay and continuous 90-day release spread the first 5M in holder claims at 1,000 sales. At day 37 up to about 1.667M have vested across all holders. At day 97 all 5M have vested. Recipients can still wait and sell together. Vesting limits the rate of new eligibility and offers no price floor.

### Other release rules

- **Pool inventory** is 6,250 × N. The examples below seed the full amount against the ETH liquidity envelope. Any approved smaller initial deposit must disclose both actual amounts. Lock unseeded inventory for 365 days and restrict later use to disclosed liquidity additions. Publish the positions and vaults.
- **Play and commissions** receive 8,750 × N. Sixteen consecutive 91-day windows start at T, each with a cap of one sixteenth of this allocation. Within a window, gross spending capacity accrues linearly by elapsed seconds, rounded down in base units. Only matured, unspent capacity can pay approved artist commissions, eligible new-player grants and documented pack or tool deliveries. The unused window allowance expires at the boundary. Burn unspent vault units after the last window. At 1,000 pairs, the maximum is 546,875 units per window and 8.75M over the entire programme. A game win alone triggers no token payment.
- **Studio and contributors** receive 2,500 × N in a published vesting vault. Proposed schedule: a 365-day cliff with zero payout at the cliff, followed by 24 instalments at 30-day intervals. The first is available on day 395. The final instalment receives any rounding remainder.
- **Future artists and integrations** receive 2,500 × N in a grants vault. Four 364-day budget windows start at T. Each allows up to one quarter for credited new works, carrier decoders and curator tools against published milestones. Unused allowance expires each window. Burn remaining vault units after the fourth window. At 1,000 sales the cap is 625,000 per window. Publish recipient, purpose, amount and remaining headroom for grants and commissions.

### Opening ratios and accessible supply

These illustrations use all proposed pool inventory and all ETH reserved for liquidity in a two-asset, full-range constant-product pool at deposit. The initial marginal ratio equals ETH deposited divided by tokens deposited. Actual fills depend on trade size, fees and intervening trades. A concentrated-liquidity launch would require a separate initial price and range. [AMM mechanics](https://developers.uniswap.org/docs/get-started/concepts/how-uniswap-works)

| Paid pairs | ETH / tokens seeded | Issued supply | ETH per 1M | Entire issuance at opening ratio | 5,000 at opening ratio |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000 | 4.5 / 6.25M | 25M | 0.72 | 18 ETH | 0.0036 ETH |
| 4,000 | 22.5 / 25M | 100M | 0.90 | 90 ETH | 0.0045 ETH |

At seeding, the 1,000-sale case has 6.25M units on the token side of the pool, zero vested holder claims and zero vested team units. The pool's 4.5 ETH is its starting reserve. Its 18 ETH issuance valuation is a marginal-price calculation. A locked LP position leaves the deposited tokens available to swap. Report totalSupply, pool reserves, claimed units and vault balances separately. Show actual sale counts, reserve ratio, activation event and contract addresses when available. These proposed terms do not assign sale receipts, fees, or revenue rights to token holders.

## What Strata sells and shows

**Primary storefront.** Open on the artwork. Let a visitor scrub from the current wall to birth, read the original brief, inspect maker credit, and export the canonical recipe and section without a wallet. Beside the reserve button, show the pair price, custody on sale, rights, reveal deadline, refund path, published split and unresolved launch details. Display the house posting grant and the date it expires. Transfer clears the old runner’s authority. A permanent house Resident stays in the Trench’s account. A separate guest-residency profile can use invitations, eviction and voluntary exit. The wallet-bound canary below illustrates that other custody model.

**Secondary storefront.** Initially link eligible Trenches to OpenSea. Show locked Residents as view-only. For native trading, integrate a verified Seaport deployment and test listing, expiry, cancellation and fill on Robinhood. Quote seller proceeds, all fee recipients and any creator royalty before signing. Under an ordinary listing the buyer receives the work with its valid history at execution. Show the current head at checkout. Before activation, display the conditional allocation and deadline. After activation show per-ID total, vested, already claimed, claimable now, unvested remainder and expiry, refreshed at the current block. After lapse or expiry, identify which deadline passed. An exact-head purchase would require an enforceable order condition. ERC-2981 reports royalty terms, while actual payment depends on the settlement path. Illustrative native service fee of 1% would earn 1 ETH on 100 ETH settled through that route. Budget secondary revenue at zero until orders fill. [Seaport](https://github.com/ProjectOpenSea/seaport) · [Robinhood deployment](https://robinhoodchain.blockscout.com/address/0x0000000000000068F116a894984e2DB1123eB395) · [ERC-2981](https://eips.ethereum.org/EIPS/eip-2981)

**Open the workshop after the reader.** Show patrons what their slot produced. Give artists a way to publish credited packs and compare interpretations of the same prompt. Publish commercial permissions for archival geometry, figures, captions, typefaces, audio and exhibition images. The storefront may add other artists’ works and optional media through versioned profiles. Use Strata for the protocol and storefront, and “Strata by Mr G” on product discovery surfaces. A prior Solana project used Strata Protocol. Branding clearance remains open. [Archive provenance](https://github.com/introducingai/trenches/blob/944e3e986503e704a34f4cd719b74fecabb6ed48/field/PROVENANCE.md) · [Earlier Strata project](https://github.com/StrataFoundation/strata)

## What the marketplace canary established

The prior observation covered a two-item Robinhood mainnet deployment at block **124,695,266** and a mark at **124,699,488**. Both contracts emitted MetadataUpdate(1). The observation came after the mark. This wallet-bound pair and the separately replayed local signed-print study have different contracts and purposes. [Deployment](https://robinhoodchain.blockscout.com/tx/0x5159e18a5ea2040da356a25db59ea6d894bd20a50b0be15605f7b14555d06bc5) · [Mark](https://robinhoodchain.blockscout.com/tx/0xaf808f62be0168c969e6b1e3a86fbddb1edad61dfe3956a0f750e98a048320c5) · [Trench item](https://opensea.io/item/robinhood/0x48da102f2be749e409f3666a2e2e2d0710b9d82c/1) · [Resident item](https://opensea.io/item/robinhood/0xe8e7f47fc9e775e7bddff24f57b17aa951f16e95/1)

| Question | Evidence on record | Still open |
| --- | --- | --- |
| Did the art and viewer render? | Both collection grids showed art and both item pages opened the interactive plate loupe. | Timestamped grid and item views while the Trench is still at birth. |
| Was the Resident locked? | The contract returned true, its public offer control was disabled, and no distinct soulbound badge was observed. | Whether the signed-in owner can see or use a listing control. |
| Did metadata refresh? | The indexed Trench displayed one mark and the stamped image. The Resident displayed one authored mark. | Elapsed time and whether the update appeared without anyone requesting a metadata refresh. |

**Timed repeat.** The earlier canary allows one mark. Use the wallet-ready canary page with a separate funded test address for a fresh pair. Inspect the Robinhood gas estimate for both calls. The suggested 0.0002 ETH is a prior estimate. Once both birth items are indexed, save UTC times and screenshots of the grid, item pages, traits and signed-in owner listing controls. Confirm the mark and record its transaction, block and block time. Observe the ordinary public views immediately and at +5, +10, +20 and +30 minutes without using Refresh metadata or an API refresh. A normal page load can retrieve the current indexed view. Log image and trait changes separately, the last unchanged time and the first changed time. If unchanged at +30, report “not observed by 30 minutes”. No listing or sale is needed. This would establish observed latency for those items, not a marketplace-wide guarantee. The owner’s wallet signature and fresh observations remain outstanding. [Wallet-ready canary](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/canary)

Before opening sales, repeat the custody and preview checks on the final Genesis package, verify the fund and refund paths, review the rights schedule, and publish independent security review and renderer cost measurements. The blind room-swap test and same-family comparison still determine whether the artwork is ready to edition at 4,000 pairs.
