# Recurring press setup

`RecurringPressSetup.sol` initializes a new research edition on Robinhood testnet and returns the previously deployed `FinitePress` runtime directly from Solidity's `type(FinitePress).runtimeCode`. It writes the edition identifier, controller key commitment, cap and starting epoch. Setup issues zero impressions and verifies zero ML-DSA signatures. The original two-impression edition stays at capacity.

The comparison edition starts with 16 available impression numbers. The measured opening is one ordinary call to the deployed press. It authenticates a controller-signed Merkle root covering numbers 1 through 8. The next eight ordinary transactions each present one position and its three sibling hashes. Each claim checks membership, consumes the position, and records its numbered impression and recipient. The contract can open additional roots under this controller for remaining numbers until the cap is exhausted.

The fixed testnet suite, expiry checks, revocation and signed domain are the same as the earlier press. The setup contract uses the same initial storage positions as the published contract. The compilation script compares their labels, Solidity types, storage slots and offsets and verifies the entire resulting runtime against the deployed bytecode hash `0x295295c89155f3829deabdf58e75b5af2af7db537e063077883486ee02d48fdb`.

## Replay

From the proof site repository root, install the pinned JavaScript dependencies. The replay uses Node 24+, Anvil, and the verifier runtime published in the sibling ownership kit.

```sh
npm ci --ignore-scripts --prefix pq01/press
npm ci --ignore-scripts --prefix pq01/recurring
node pq01/recurring/contracts/compile.cjs
ANVIL_BIN=anvil node pq01/recurring/rehearse.mjs
```

The replay checks each receipt, each exact calldata payload, the ML-DSA signature, canonical inclusion, the runtime, and all eight recipients. Auxiliary local checks reject an unauthorized recipient, replayed opening, and reused position. A second local root then issues impression 9 from the same address. Its two extra transactions are excluded from all first-batch measurements. The checker reads branch state at the final benchmark block, so further activity does not change the original result.
