# Genesis pair assignment

One reservation receives one number between 1 and 4,000. After reservations close, that number identifies one Trench design and one independently assigned Resident design. Both catalogues and their licensing terms must be fixed before payment. A catalogue count describes all available designs. A partial sale can produce different minted trait frequencies.

This module returns catalogue IDs. The active Genesis custody profile decides where to mint them. Under the trench-bound profile the reserved recipient receives the transferable place and its house resident stays bound to that trench when it sells. Both links must be recorded atomically, including the collection addresses. The comparison wallet-bound PairPress uses a different custody profile.

## Before and after entropy

| State | Permitted action and invariant |
| --- | --- |
| Before opening | Freeze both ordered catalogue manifests, renderer, rights, custody profile, price, cap, sale deadline, verifier configuration, confirmation period and reveal timeout. Publish their commitments. |
| Open | Escrow each payment and record the next one-based seat, payer and recipient. Freeze that assignment. |
| Closed | Anyone may close at sellout or at the deadline. Freeze final seats sold. Only then request independently verified entropy. Permit exactly one authenticated request against that snapshot. A zero-sale closure is terminal. |
| Revealed | Consume a valid response once. Record fulfilment independently from the word so zero is valid. Anyone can claim a sold seat for its recorded recipient. Mark it claimed before callbacks and revert the whole pair on failure. A rejecting receiver can retry its own claim. Unlock proceeds under the published sale terms. |
| Expired | If no valid response arrives by the predetermined cutoff, anyone may expire the closed sale. Accept fulfilment strictly before the cutoff. Each original payer can withdraw their own accrued refund once. Minting and late fulfilment are disabled. |

For 73 reservations, select 73 distinct entries in each full 4,000-design catalogue. Unclaimed seats retain their assigned designs. Unsold seats cannot be sold after the reveal. There is no discretionary extension, reseed, second request or operator-selected fallback. Claim order does not affect the results.

## Allocation algorithm

The key is Ethereum Keccak-256 of ABI encoding `(bytes32 profileTag, uint256 chainId, address sale, bytes32 catalogueRoot, uint16 finalSold, bytes32 verifiedEntropy, uint8 cabinet)`. The tag hashes the UTF-8 string `The Trenches Genesis allocation v1`. Cabinet 0 is Trench, 1 is Resident. The root must bind **both ordered** catalogues, their tags, canonical serialization and renderer revision.

1. Validate `1 <= seat <= finalSold <= 4000`. Set `x = seat - 1` and split this 12-bit number into six-bit halves L and R.
2. For r = 0…9 compute `F = low6(keccak256(key || uint8(r) || uint8(R)))`. Replace the halves with `(R, L XOR F)`.
3. Rejoin the halves. If x is 4000…4095, pass it through the same ten rounds again. Return the first result below 4000 plus one. Evaluate each cabinet independently.

Each round is invertible. Skipping outside states in a permutation cycle preserves a bijection on the retained states. There are 96 outside states, so at most 97 evaluations per assignment and at most 1.024 evaluations on average over the entire cabinet. Equal numeric IDs across the two collections are valid. A simple rotation reveals its offset from one observed assignment. This construction avoids that linear relationship. It makes no claim of sampling uniformly over all 4000! permutations.

Test fixture seat 1 returns Trench 1847 and Resident 3230. Seat 4000 returns Trench 2262 and Resident 737. The vectors pin both keys, selected boundary cases and the SHA-256 of every one-based assignment in order. From `field/evm`, run `node --test test/genesis-reveal.mjs`. Set `TRENCHES_FULL_REVEAL_PARITY=1` to check all 8,000 assignments in compiled Solidity against JavaScript on a local EVM.

## Fairness and liveness

The paid sale requires target-chain availability of a proof-verifying entropy source. Authenticate the request, provider and snapshot. Allow enough time for confirmations after the last reservation. A provider that can learn the word and withhold it may choose to abort the sale. Full refunds limit the effect of a stall. Availability, non-collusion and sufficient chain finality remain assumptions. The sample entropy is public. The library has no payment, claim or randomness-delivery implementation. Review those integrations and worst-case cycle-walk gas before freezing a paid sale.

## Session grants and wall settlements

A narrow EIP-712 grant can authorize one session key, defined actions on a specified trench and resident, a maximum number of accepted marks and an expiry. Bind chain, contract, posting epoch and nonce. Require the current wall parent and round ID on each append. Apply the custody profile’s authority rules. On a place sale invalidate the previous operator’s grants while preserving the permanent house identity and wall. Explicit revocation or a posting change also invalidates outstanding session grants. Transfers, spending, upgrades and new invitations require separate authority.

A canonical commission can commit one winning stratum for the round. Freeze the tie policy before entry closes. A joint win can settle one composite mark with both artists credited. Consume the round ID once and bind the parent head, selected entries, recipe and exhibit SHA-256 in the authorization. A verifier or declared settler attests to the offchain voting outcome. Reconstructing the canonical stratum requires the onchain recipe and renderer; the separate archive hash verifies the exhibition file.
