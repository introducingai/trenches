# Robinhood testnet benchmark runner

The studio commission uses one dedicated gas payer (`0x6145eCa20AEd882F15b1138a6D06Be3716Bf9674`) and its first ten nonces. Nonce 0 creates the press, nonce 1 opens a single signed root, and nonces 2 through 9 claim impressions 1 through 8 in separate transactions. Each transaction sends zero ETH in value. The press resides at `0xFf0fcbe46eD0aD6B6B089ef98f77f25f4f82BB65`. Its deployment is established by a successful receipt and matching runtime.

Install the dependencies in the recurring and press directories. Run the status command from the source root to read the current chain ID, payer balance, nonce and fee quote from Robinhood's public testnet RPC.

```sh
node pq01/recurring/runner/run.mjs status
```

The operator runs the commission with the supplied payer file and a dedicated private journal directory outside the repository. The payer file contains one 32-byte Ethereum secret in hex, with file mode 0600. Store an independent protected backup of the payer and the journal, including its separate ML-DSA controller seed. The runner creates the controller key locally. The authorization binds this chain, contract, edition, batch interval, recipients and numbers. A fresh intent uses a seven-day validity window.

```sh
node pq01/recurring/runner/run.mjs run /private/path/to/testnet-payer.key /private/path/to/journal
```

On a restart, pass the same paths. Before submitting each transaction, the runner persists its fully signed bytes and hash. It reads existing receipts, checks the transaction nonce, and broadcasts only the saved bytes for that step. A reverted receipt or a conflicting nonce stops the run. A pending receipt can be checked by running the same command again. Once all ten have succeeded, the checker verifies the canonical blocks, the deployed bytecode, the single signed root, all eight recorded recipients, and the final consumed-position bitmap. The verified report is written to `verified.json` inside the operator journal.

The fee limit for the whole run is 0.00030 test ETH. For each new signature, the runner reads the live estimate, fee rate and balance. It caps the gas price at 0.025 gwei and the individual gas limit at 16,777,216. Actual fees and transaction hashes are logged at inclusion. Remaining test ETH stays on the dedicated payer.
