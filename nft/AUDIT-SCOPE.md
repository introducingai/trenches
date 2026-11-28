# Canonical deployment and audit target

The chosen NFT line is **StrataTextPair, RecipePressV2 and FieldWitnesses**. The pair implements Strata profile 3. The current field policy produces receipt schema 4 and still emits compact recipe format 2. These version numbers identify different interfaces. No contract fork accompanies the new game.

| Component | Reason to review |
| --- | --- |
| StrataTextPair | The only intended NFT issuance entry. It records the exact brief, halfway rule, immutable winning recipe and witness subset. Review owner/runner authority, sale invalidation, UTF-8 bounds, typed signatures, historical reads and page offsets. |
| StrataPair and TrenchPair | Both are live inherited code inside the deployed pair. Review the history chain, role separation, owner nonce, runner lifecycle, creation and transfer of the bound resident, replay and metadata. Their standalone deployments are historical. |
| FieldWitnesses | Separate contract. The quorum authorizes checkpoints and roster rotation. The witness operators control the observed truth of the field result. |
| RecipePressV2, CutPageV2, OriginalCuts, MarketPageV2 | Immutable recipe validation, rendering and vector cut data. Originals and MarketPageV2 are compiled into the renderer or its constructor; CutPageV2 holds the market asset bytes. |
| BoundResident, CutAccount, PrintRenderer, ArtworkBytes | Deployed through the pair, at opening or as new strata arrive. These component contracts implement NFT locking, the token-bound account, birth rendering and immutable code pages. |
| OpenZeppelin and the ERC-6551 singleton registry | The manifest fingerprints every Solidity import the compiler actually reads. The registry is a separately deployed prerequisite with pinned address and runtime hash. Its call creates the token-bound account proxy. |
| Field and relay | Review HTTPS origin selection, SQLite or D1 settlement, frozen-game dispatch, exact candidate and vote reconstruction, authentic quorum operation and optional on-chain sponsorship evidence. The contract checks signatures and the submitted recipe. Witnesses verify the wider receipt. |

The old standalone TrenchPair, PressPair, RecipePress and StrataPair deployments, the browser’s early paired specimen and the wallet-bound Pair Press under `field/evm` retain their own addresses, artifacts and readers. The JS version dispatcher includes earlier game policies to reproduce archived outcomes. The optional Supply deployment has a separate operator and code-hash pin. Its economic rules require their own review if it is introduced.

## Reproduce the proposed audit target

Run from `nft/` with Node 22.13 or later and the repository's `field/` sibling.

```sh
npm ci
npm run check
npm run build
npm test
```

`npm run check` rebuilds the three top-level Solidity entry points, resolves their entire compiler import closure, regenerates the machine-readable description and compares it to [audit-target.json](audit-target.json). The manifest pins Solidity and OpenZeppelin sources, compiler version and optimizer settings, artifact creation bytes and ABI digests, immutable-runtime templates, both dependency lockfiles, local build/field/relay module hashes, the registry and all four constructor artwork inputs. The module list covers local JS imports and re-exports reachable from the named build, settlement and relay roots, including literal dynamic imports. npm locks external package resolutions. Deployment secrets, RPC trust, live witness configuration, field database operation, and IP ownership require independent review.

`npm run build` verifies that exact manifest and writes three ABI/bytecode artifacts to the ignored `build/` directory. Runtime-template hashes describe the compiler's unpatched outputs. Deployed immutables and data pages depend on the actual constructor input. The reported pair init length includes the fixed artwork and both reference addresses. Council length is the largest supported roster of eight members. Compare a deployment with its actual encoded constructor, immutable values and external state before attesting a live address.

Normal deployment uses `npm run deploy:testnet -- --broadcast` and the explicit testnet and witness configuration in [STRATA-TEXT.md](STRATA-TEXT.md). It rechecks the canonical manifest before any contract creation, requires chain 46630, and verifies the registry bytecode. Existing historical operators can explicitly select the older specimen with its documented `--legacy-v2` option. Only an intentional revision should regenerate the commitment with `node scripts/check.mjs --write-manifest`; review the manifest diff alongside the source diff before adopting it.

## What is being proposed

This is the intended reference line **for audit**, demonstrated by a free single-edition specimen. It mints trench token 1 and its locked Billposter, both tied to study 0003. The published 4,000-card catalogues are design and reveal inputs. A 4,000-pair constructor or factory, randomized sale and reveal, marketplace verification on a supported production chain, final economic or rights terms, and an independent security audit are outstanding.

The v4 studio writes its alternative revisions and selection evidence into the field receipt. Each witness regenerates every entry, role, image digest, alternative, selection and vote under the receipt's exact policy before signing. A changed alternative fails verification even if someone recomputes the entire JSON's SHA-256. The existing chain commitment authenticates the v4 receipt. The chosen brief, halfway rule and winning image remain readable solely from contract state. Retrieving the losing alternatives or individual vote evidence requires a surviving copy of the matching receipt.

Pinned regression receipts for [v1](test/fixtures/field-round-1.json), [v2](test/fixtures/field-round-v2.json) and [v3](test/fixtures/field-round-v3.json) remain in the test suite. The v3 fixture is the local v0.3 packet receipt with SHA-256 `0x28455c4d375c5508dff604e0385a26a4214db1ed4700236a59539ec42db9dfed`. The suite replays this archive, simulates its original signed data shape against the current pair, and sends a newly played staged v4 result through the normal CLI on local Ganache.

## Verified local v4 sample

A staged commission on local Ganache passed preparation, independent witness signing, simulation, submission and a subsequent sale. Its 32-byte brief, 37-byte rule and 110-byte winning recipe occupied a 340-byte immutable page. The posting consumed 492,786 gas with 1,476 calldata bytes. After transfer, estimates were 35,793 gas to read both strings, 246,681 for the historical SVG and 1,149,697 for current metadata. The fixed pair deployment consumed 9,859,078 gas. The finite sample illustrates this one work and local fee schedule.

The normal NFT suite passed 19 tests and left one optional stress test to its separate invocation. Running `TRENCHES_PRESS_STRESS=1 node --test --test-name-pattern='12,000 pseudorandom' test/market-game-v4.mjs` passed 12,000 additional rooms, 48,000 submitted prints and 144,000 candidate halfway revisions.
