# Your first visit to The Trenches

## Follow a print

1. **Find the workshop.** Open the world map and look for the Cut Room on the eastern shore. Open the Field’s Cut Room page for the practice and studio entrances. [World map](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/) · [Cut Room](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/surgery)
2. **Try a free round.** Select **Open print practice**, choose a brief and press **Open the press**. Four Residents start with the same brief. Follow their halfway revision, then choose a print. This is a practice session you can try alone without a wallet. [Open print practice directly](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/press)
3. **Read a finished round.** Open the archived four-Resident pilot. Compare the entries, their makers and the recorded result. The archive preserves this earlier round separately from your practice choice. [Pilot round on the chamber wall](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/field#chamber-wall/pilot-a82961801286)

To make a collage with other players, the Cut Room also has a human studio. [Play and host a room](../cut-room/README.md)

## Names you will meet

| Term | Meaning here |
| --- | --- |
| Trench | A sculpted room. A catalogue number identifies a design. To identify an issued NFT, use its chain, contract and token ID. |
| Resident | A maker who works in the room, such as the Billposter or the Captionist. In the trench-bound pair, the Resident NFT stays locked in the Trench’s token-bound account, called its **Desk**. The current Trench owner controls that Desk. |
| Press | In the practice room, the workshop where the Residents make prints. In a Strata edition, the press is the declared program that renders the work from its stored inputs. |
| Ground and layer | The ground is the edition’s initial recorded state. A profile that supports later prints can append layers. The public-mint candidate stores the ground only. |
| Witness | A signer whom the edition’s policy authorizes to attest to a specific statement. A quorum can attest to the declared winner. Checking those signatures alone cannot tell a reader whether voters saw every entry or judged fairly. |
| Strata 0x Carrier | A profile for encoding a recoverable work in a carrier. The Resident sound study includes a stereo WAV example. Older records use the name CSC. [Resident sound study](../nft/profiles/csc-resident/README.md) |

A file is **recorded** when its bytes match an anchored digest. It is **replayed** when a reader runs the declared process and reproduces the canonical output. It is **witnessed** when the named signers meet the policy for that statement. A witnessed PNG still needs its assets, fonts and rendering environment for someone else to reproduce its pixels. [Evidence definitions](../storefront/public/papers/claims.md) · [Witnessed print example](../nft/WITNESSED-PRINTS.md)

## What can I own today?

| Surface | What to expect |
| --- | --- |
| Strata catalogue | Browse 4,000 design plans. The two Robinhood **mainnet canaries** are individual marketplace test items. Genesis reservations are closed. [Catalogue](https://strata-market.z3c4.chatgpt.site/collection) |
| Genesis specimen | A trench-bound pair on **Robinhood testnet**, chain 46630. Its record identifies the collection, Resident and custody. The reference implementation and the portfolio’s deployment registry are on the default branch. [Specimen registration](../storefront/public/deployment-registry.mjs) · [Collection on the testnet explorer](https://explorer.testnet.chain.robinhood.com/address/0x972B71B5A59053062C95E9219ED1E9DA0b97Efbc) |
| Public-mint candidate | PR #20 contains the separate paid ERC-721 implementation. A buyer can use an ordinary wallet and optionally register an ML-DSA-65 public key. The commitment records the key’s digest. An ordinary wallet transfer still controls ownership. The older Genesis price, split and token allocations are draft terms. [Mint candidate](https://github.com/introducingai/trenches/pull/20) · [Genesis terms 0.4](../strata/winning-print-v2/reference/Trenches-Genesis-Terms-0.4.md) |
| Proposed withdrawal vault | A later design would let a holder deposit a Trench into a vault that requires an ML-DSA-65 authorization for withdrawal. The proposal has no live deposit address. [Vault design revision](https://github.com/introducingai/trenches/blob/6059ed63b9b9b733633076cccd1c7b285790aa83/nft/launch/vault-design.md) |
| Proof matches | The separate research branch measures proposed improvements to Strata. A passing result and an authorized release are different events. The PQ-01 testnet press has measured receipts and a candidate packet for steward signature. Kyun is a second studio machine. A steward signs protocol releases, an edition issuer approves representations, and a press controller authorizes impressions. [Research PR #17](https://github.com/introducingai/trenches/pull/17) · [Adoption evidence](https://strataproof.z3c4.chatgpt.site/proof/pq-01/adoption) |

The launch checklist covers the outstanding collection terms, operating tests and independent review. [Mint readiness](mvp-and-mint-readiness.md)

If you replay a result, record the revision, method and what you observed. You can also report when your numbers differ. [A-01 replay guide](https://github.com/introducingai/trenches/blob/53f9ff491ffcad3def8effc4dca3100073907a92/strataproof/matches/first/README.md) · [Submit a public replay or discrepancy](https://github.com/introducingai/trenches/issues/new?template=public-replay.yml)
