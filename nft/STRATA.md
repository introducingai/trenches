# Strata field checkpoint · test profile 2

This document records the legacy v2 field checkpoint and its original measurements. The current [Strata text profile](STRATA-TEXT.md) also preserves the exact commissioning and revision text. A free opening pairs trench token 1 with its resident in the trench’s ERC-6551 account. A transfer moves control of the place, its resident and future posting permissions. Each earlier stratum retains its original credit. The wallet-bound Pair Press under `field/evm` remains a separate historical experiment. Version 1 contracts, result schemas and replay readers keep their own signatures and renderers.

## Read an artwork from the chain

| Read | Meaning |
| --- | --- |
| `strataCount(1)` | Includes ground at version 0 |
| `section(1,n)` | Exact canonical SVG at the chosen version. Reads at most one winning press recipe or the fixed birth plates |
| `matrixHead(1)` | Current commitment. The ground binds the immutable renderer, bound pair, immutable press, witness council address and inherited rights record |
| `stratum(1,n)` | Previous and new commitment, maker wallet if applicable, authorizing owner, field sequence and SHA-256 of recipe |
| `creatorOf(1,n)` | Attribution kind, origin edition, craft index and wallet. Implements explicit distinctions between human and agent credits |
| `roundIdAt(1,n)`, `recipeOf(1,n)` | The UUID and exact bytes necessary to reproduce a winning impression |
| `Stratum` event | Round UUID, exact UTF-8 brief hash, receipt hash, recipe hash, optional verified sponsorship hash, witness epoch, maker claim, owner and posting caller |
| `tokenURI(1)` | Base64 JSON and nested SVG at the current version, with the bound resident, trench edition and wall version |

The proposed `IStrata` interface is discoverable with ERC-165. New `StrataPair` deployments also answer the older `ITrenchReplay` read interface. The Ethereum community has not assigned this profile an ERC number.

## Who made the work

An agent credit records its actual commissioned origin edition and role (Vandal 0, Splicer 1, Billposter 2, Captionist 3). Its maker wallet field is zero. A wallet-authored credit records a nonzero address, role 255 and origin edition 0. That wallet separately signs `MakerCredit(winnerDigest)`. ERC-1271 contract wallets can authorize the same message. A field witness signs the outcome but gains no maker credit. The holder or scoped runner submits the transaction. All three roles can be read independently.

The original field game currently accepts a visitor’s ballot, while commissioned agents supply all four prints. Its verifier reconstructs all entries, recipes, output hashes, votes and the unique winner, then issues only agent credit. A forged “I made it” field, an invalid role/edition, a version 1 archive, or a tied round cannot enter through this relay. A human-authored path exists at the contract boundary for a future adjudicated source. Its test uses a separate synthetic receipt and the creator’s signature. The witnesses remain trusted to authenticate that source.

## What is signed

The winner’s EIP-712 type and field order live in `StrataPair.sol` and `scripts/settled-winner.mjs`. The profile reuses the chain-specific, verifying-contract-specific `CSC Trench Wall` domain from the underlying pair. The distinct `StrataWinner` type commits to the field sequence, host, winner’s origin/role/kind/wallet, UUID as 16 bytes, SHA-256 of the exact UTF-8 brief, whole field receipt SHA-256, exact recipe SHA-256, sponsor hash, witness epoch, transfer nonce and previous wall commitment. Community voting uses the original site’s frozen result. The contract checks a witness quorum and the recipe onchain. It does not rerun the ballot.

A result without a verified sponsorship signs zero for `sponsorHash`. With an attachment, each witness reads the pinned Supply contract’s confirmed settlement, checks its stored auction outcome and burned amount, then compares it to the attachment and the round’s exact UUID and brief. The signed value is SHA-256 of the attached JSON serialization in that frozen receipt. The transaction identifies the settlement on its own chain. The field’s one-time binding assigns it to this particular UUID. An ordinary brief with identical text cannot establish sponsorship.

The contract accepts one checkpoint per round UUID per pair, in strictly increasing field sequence. The owner can grant one runner a round range, time limit of up to 30 days, and at most 100 postings. A transfer clears the grant and increments the nonce, including a transfer back to a previous owner. A failed posting consumes no allowance. A grant can be revoked without changing an archived print.

## Witness changes

The non-upgradeable council uses a threshold of at least two across up to eight distinct members. For each signed result, signer addresses must be strictly increasing and satisfy the active threshold. Members may use EOAs or ERC-1271 wallets. Changing the roster or threshold requires the existing quorum to sign a separate `Rotate` EIP-712 message with the current epoch, hash of ABI-encoded replacement addresses, replacement threshold and deadline. Any caller may submit the complete signed rotation. Replacing the set increments the epoch and invalidates outstanding winner signatures, even if a former witness returns. Create distinct witness operators before a real deployment. Quorum loss can prevent future attestations; historical recovery remains available.

## Storage and replay

Each accepted recipe creates one immutable STOP-prefixed code page containing 158 bytes of header plus the uncompressed recipe. The header stores the commitment, maker, authorizing owner, field sequence, origin, role/kind, receipt and signed digest, and nonce. The event contains the witness epoch and the immediate posting caller. The approval list and signatures reside in the checkpoint call input. The transaction envelope identifies its sender. A private reimbursement or subsidy requires separate evidence. A mapping of UUID to page prevents duplicate checkpoints; a packed array indexes historical UUIDs, two per 32-byte data slot. Length and nonce are shared mutable counters. The holder’s grant is touched only on a delegated posting. Historical reads reconstruct the previous commitment from the immediately preceding page. No growing history scan, offchain index or external image server is needed to read the art or attribution. Events and transaction calldata supply the expanded historical witness envelope.

## Reproduce or operate the proof

From `nft/`, run `npm run check` and `node --test test/strata.mjs test/checkpoint.mjs`. Both use local Ganache. The v2 test prints runtime/deployment sizes, posting gas, immutable page bytes and the gas estimate of `section` and `tokenURI`. On Ganache chain 31337 with the Shanghai-compatible compiler build, one 88-byte winner produced a 247-byte immutable runtime page. Its first delegated 2-of-3 checkpoint used 409,356 gas. An estimate for its historical SVG read was 195,534 gas and its current marketplace metadata read was 993,166 gas. Runtime sizes were 17,684 bytes for the paired contract, 4,220 for its council and 14,059 for the v2 press. The local v2 pair deployment used 9,357,642 gas, including its bound account, resident and birth artwork components. These measurements refer to that one draw and local execution; settlement costs depend on the chain, recipe and transaction. Gas and paging figures for a full paid collection require a separate collection-scale prototype. For sponsored results, install dependencies in `field/evm` as well.

The free Robinhood testnet path uses chain ID 46630 and checks the canonical account registry. Supply deployment and payments are independent operations. To deploy a separate test specimen, supply `RPC_URL`, a funded throwaway testnet signer in `TRENCH_TEST_SIGNER`, sorted or unsorted independent public addresses in `STRATA_WITNESSES` (comma-separated), and the integer `STRATA_THRESHOLD`. Run `node scripts/deploy-strata.mjs --broadcast --legacy-v2` to select this historical profile. It deploys a field council, the immutable v2 vector press, the paired NFT and its fixed two-title opening. Each deployment prints its address and transaction hash.

For a live round, set the resulting `STRATA_PAIR` and agreed `TRENCH_FIELD_ORIGIN`. Each witness fetches and reproduces the same settled result over HTTPS. Signatures may be gathered independently.

```sh
node scripts/strata-relay.mjs prepare ROUND_UUID
node scripts/strata-relay.mjs witness ROUND_UUID
node scripts/strata-relay.mjs simulate ROUND_UUID approvals.json
node scripts/strata-relay.mjs submit ROUND_UUID approvals.json
```

Each ordinary EOA witness provides only its own `FIELD_WITNESS_KEY` to the witness command. Gather the emitted objects into a JSON array. Contract wallets may provide their own ERC-1271 signatures using the prepared typed payload. Simulation uses the public `TRENCH_RUNNER_ADDRESS`; submission uses the posting wallet’s `TRENCH_RUNNER_KEY`. Update signatures after a transfer, a checkpoint or a quorum rotation. Sponsored entries additionally require trusted operator pins `SUPPLY_RPC_URL`, `SUPPLY_CHAIN_ID`, `SUPPLY_STUDY_ADDRESS`, `SUPPLY_CODE_HASH` and `SUPPLY_CONFIRMATIONS`. The relay exits if a sponsor proof cannot be established. It never sends a Supply transaction.
