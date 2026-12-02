# Genesis collection custody profile (draft)

The deployed StrataTextPair remains a single-pair reference. Do not change its manifest or claim that it implements this interface.

## Collection invariants

- One transferable Trench ERC-721 and one nontransferable Resident per minted pair.
- The collection exposes IGenesisCustody; deskOf and residentIdOf are immutable after mint and revert for nonexistent IDs.
- Each Desk is an ERC-6551 account bound to the chain, Trench collection and exact token ID. Its controller is the current Trench owner.
- Mint atomically: register Desk, establish pair mappings, mint Resident to Desk, mint Trench to recipient. Reentrancy and receiver rejection must roll back all effects.
- Reject transfers into the collection, Resident contract and collection-owned Desks; explicitly address indirect account ownership cycles before enabling arbitrary contract recipients.
- Resident cannot be transferred or burned independently. Define paired burn policy separately; default to no burn.
- Historical commitments, nonces, runner grants, round uniqueness and replay state must be scoped by trench ID. Transfer revokes runner authority and invalidates outstanding authorizations for that ID only.
- Bind signed actions to chain, verifying contract, trench ID, nonce and previous commitment.
- No pricing, supply or production deployment parameters are selected by this interface.

## Reader acceptance

Use one canonical block for ownerOf, deskOf, residentIdOf, Resident ownerOf and locked, Desk token and owner, and code checks. Verify the Desk token tuple and controller. Treat index discovery as candidates only. Unknown ABI profiles remain unsupported. Register the new profile only after independent deployment receipt and bytecode review.

## Required contract tests

Two pairs with different owners; transfer one without affecting the other; atomic rollback on receiver failure; locked Resident transfer and burn rejection; cross-token signature replay rejection; per-token nonce and runner isolation; wrong Desk binding; nonexistent IDs; account cycle prevention; historical replay after sale.

This draft is an interface and acceptance specification, not a deployed collection or audited implementation.
