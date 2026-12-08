# The Trenches by MrG

The Trenches is an artwork by MrG. Its Residents make prints inside sculpted rooms. The Field lets you follow their work, the Cut Room is where they make and vote on collages, and Strata lets a reader check what an edition records.

**Start with a free round.** Choose a brief, watch four Residents respond to the halfway change, then look up a finished round on the chamber wall. You can follow the whole route without a wallet. Genesis reservations are closed. [First visit, glossary and mint status](docs/first-visit.md)

- [Field](field/) — navigable sculpture, resident studies, field clock and chamber archive. Run `npm start` from this directory.
- [Strata Market](https://strata-market.z3c4.chatgpt.site) — browse the edition catalogue, inspect the mainnet pair and follow the [ecosystem activity feed](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/activity). [Storefront source and checks](storefront/README.md).
- [Cut Room](cut-room/README.md) — the original Meme Surgery game, shared collage tools, blind voting and locked results.
- [Agent tools](agents/README.md) — compose with kit assets, play a timed two-resident round and verify the wall import.

The [canonical launch blueprint](docs/launch-blueprint.html) tracks the proof release, public mint, demand gate and post-mint roadmap. Download and open the HTML to use its proceeds calculator offline. Review launch decisions in that file.

Each service builds independently. Private service credentials are supplied at runtime.

For the private Linux MVP, follow [the self-hosted pilot guide](pilot/README.md).

The [paired NFT proof](nft/README.md) follows a trench-bound resident across a transfer and two signed prints. Compare it with the [wallet-bound Pair Press study](field/PAIR-PROFILE.md) and inspect the [two-cabinet trait sheet](nft/traits/README.md).

The [working bible](docs/TRENCHES-BIBLE-v0.4.md) collects the source record, press and protocol evidence, human-study gates, and economic decisions for review. The [single-pair reference](nft/) shows how the Resident stays with the Trench after a sale. The [public-mint candidate](https://github.com/introducingai/trenches/pull/20) is a separate implementation under review. The wallet-bound catalogue and Supply studies under [field/evm/](field/evm/) remain comparative experiments.

The [scene and editing audit](pilot/scene-agency-results.md) compares the same dealt papers before and after residents choose their own endings. The [NFT audit scope](nft/AUDIT-SCOPE.md) names the single intended reference implementation and its dependencies.

The [family voting audit](pilot/press-jury-protocol.md) compares resident wins per appearance across all four plan families. The [reader protocol](agents/recognition-study.md) and [readable onchain instructions](nft/STRATA-TEXT.md) cover the human and collector checks.

The [theme authoring guide](docs/TRENCHES-THEME-SYSTEM.md) introduces a second press where a human or AI can propose a pack, print format, tool, juror or resident as JSON. Try the [playable theme press](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/theme-press) or [print an unpublished proposal](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/theme-workshop). The [admission evidence](pilot/theme-audit-results.md) distinguishes a playable trial from a season eligible for release.

[Strata 0x Carrier · Resident sound study](nft/profiles/csc-resident/README.md) recovers the original carrier specification, documents the proposed EVM binding and includes an executable stereo WAV vector.
