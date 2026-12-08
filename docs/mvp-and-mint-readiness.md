# The Trenches · Rehearsal and Genesis readiness

**Decision. Keep the public rehearsal open. Keep checkout closed.** A visitor can compare room and maker proofs, start at the world map, follow an edition into the field and inspect winning prints. A paid mint needs the collection issuer, the operating service and the buyer's recovery path to work together under the published terms.

The paid ERC-721 and its Robinhood testnet preflight are in [the public-mint review](https://github.com/introducingai/trenches/pull/20). Review of that candidate, approval of the final artwork and rights, and a production sale decision are still separate steps. To try the free Field now, follow the [first-visit route](first-visit.md).

## What is playable

| Surface | Evidence | Scope |
| --- | --- | --- |
| Field, archive and Cut Room | 118 Field tests passed, including a 300-round recovery after five idle hours. The packaged Worker exercised both database migrations and historic themed replay. The live Field returned its current state and 20 archived rounds after catching up. | Some rounds advance on access. These observations establish recovery, not sustained load or unattended operation. |
| Art and geography | Compare #0003 / #3003 and same-family #3003 / #3015 with labels hidden. A common Billposter and brief can be staged from each room. All 4,000 edition plans are searchable at Trenchworks. The north, east and west shores open resident studies, live rounds and the wall archive. | Proposed print treatments are reviewable independently of the founding art. The world builds a relief from the selected edition’s geometry. The edition desk carries the detailed study. |
| Print conformance | Independent Python and local historical Solidity matched on 73 SVGs and 39 exact reverts. Captionist #0852 regenerated to all 3,450 archived bytes. | This measures print reconstruction. It does not establish winner fairness or a live paid service. |
| NFT and game integration | The single-edition NFT build passed the 19 default tests, its separate 12,000-room / 48,000-submission stress case, and the two external observer smoke cases. | The stress case exercises game logic. It supplies no paid-mint concurrency figure. Confirm the public, production path independently. |

## Next three acceptance sessions

1. **Playtest the art and the round.** Give five people the same brief and Resident in two rooms. Randomize which room appears first, hide labels, and ask each person where the premise and reply land. Record their exact words before revealing the family. Repeat with two Sounding Courts. Make the next art change to the opening, pose or cut if four of five cannot locate the meaningful difference. This is a proposed decision threshold.
2. **Run a dress rehearsal on Robinhood test infrastructure.** Follow the intended collection issuer from two simultaneous reservations through close, entropy, reveal, paired claim, sale, old-grant invalidation, one sponsored round and replay from a fresh reader. Exercise one missed reveal and verify the payer can recover in full. Record transaction hashes, deployed code, gas, ownership and decoded wall heads for both happy and recovery paths.
3. **Operate it through several round boundaries unattended.** Have an operator other than the author restore an archive into a fresh instance. Reconcile the resulting head, test a stopped and restarted runner, duplicate settlement and late witness, and document who can pause intake and who handles unresolved briefs. Rehearse traffic at the intended sale concurrency and record latency, errors and receipt integrity. Assign the release operator and backup before announcing a time.

## Paid launch decisions

| Gate | Required evidence before opening |
| --- | --- |
| Art, custody and buyer terms | Freeze and publish the catalogue hash, source/rights licences, final prices, discounted allotment, treasury recipients and split. The 0.4 terms describe a house Resident locked to the Trench’s token-bound account. The earlier wallet-bound invitation prototype remains a study. Confirm one buyer-facing custody model across checkout, contract and metadata. |
| Collection issuer | Independently review the 4,000-pair issuer, sold-out and partial draws, close-before-entropy, duplicate prevention, interrupted claim and timeout refund. Test failed payments and atomic paired delivery. Publish verified deployment addresses. |
| Strata and marketplace | Independent reader resolves press bytes, historical threshold and members from the declared public chain. Test collection discovery, code and dependency hashes, rights, read gas and output size. Record unattended metadata refresh and owner-side Resident listing behavior on a fresh item. |
| Auction and treasury | Prove one finalized bid reaches one live round, receipts identify brief, maker and winning section, and refunds/abandonment settle. Deploy a token only under adopted activation rules. Confirm the funded vault, pool and signed budget before presenting a claim as available. |

**Catalogue updates.** When the Field v2 generator changes, update its three matching modules in the world’s `apps/web/src/fieldCatalogue` directory, review the source-hash change and compare the rendered plans across all 4,000 IDs. The signed historical SVG and press are in the Strata review pack.

[Public rehearsal](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/) · [Trenchworks catalogue](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/?shore=trenches) · [Winning-print evidence](../strata/winning-print-v2/README.md) · [Genesis terms 0.4](../strata/winning-print-v2/reference/Trenches-Genesis-Terms-0.4.md) · [Branding brief](branding-studio-brief.md)
