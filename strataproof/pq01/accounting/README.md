# Gas attribution for the two-impression PQ-01 creation

Robinhood testnet block **162,338,748** contains a single contract-creation receipt for **15,490,618 gas**. The constructor initialized a press, checked one ML-DSA-65 authorization, and issued impressions 1 and 2. The contract has reusable `open` and `issue` methods. This particular press has an edition cap of two and filled both positions at creation. [Public receipt](https://explorer.testnet.chain.robinhood.com/tx/0x8733a3aad8ceb6a3793888de290e65d0dbc4f12fc9b4e89d59384fb317ecbaed)

| Part of the creation transaction | Reconstructed gas |
| --- | ---: |
| Transaction base, CREATE surcharge, input bytes and initcode metering | 281,810 |
| One-time press initialization, runtime installation and constructor return | 1,056,486 |
| Build and open the root, verify its signature, store it and emit the opening event | 14,097,733 |
| Issue impression 1 through its event | 27,353 |
| Issue impression 2 through its event | 27,236 |
| **Total** | **15,490,618** |

The input pays for executable bytes and for constructor arguments carrying the key, signature, validity window and recipient. Assigning all 281,810 framing gas to setup gives **1,338,296** for deployment and framing, and **14,152,322** for opening and issuing. The verifier's `STATICCALL` used **14,032,440** within the opening line. Independent future claim transactions each pay their own transaction base, calldata and storage-access costs.

## Reproduce

Use Node 22+ and Anvil (tested with 1.7.1). Run the following from the project root.

```sh
node pq01/accounting/split.mjs
```

Set `ANVIL_BIN` for a separate executable path and `RH_TESTNET_RPC` for a read-only RPC. The script reads the mined transaction, receipt, block and deployed verifier code from the public chain. The local EVM checks the bytecode hash that the mined constructor required for its verifier. Every execution and state mutation in this accounting takes place on a new loopback Anvil. It submits no public transaction.

The public receipt reports the combined gas and zero gas for L1. Both public RPCs tested returned “method not found” for transaction tracing. The table is a reconstruction using the exact mined calldata, creator, nonce, contract address, timestamp, chain ID and verifier runtime. The original unmodified local execution reproduced the complete receipt gas, deployed runtime and all three event payloads.

For attribution, the script repeats the creation from identical starting state and replaces a single initialization-code opcode with a zero-cost `STOP` at each boundary. Each truncated execution returns empty runtime. This records gas consumed up to that instruction without incurring runtime code deposit or modifying earlier executed instructions. The script restores the original intrinsic input cost for the replaced byte and verifies the exact expected event prefix. The inter-checkpoint differences include all nested call costs.

The checkpoints apply to the pinned creation bytecode compiled with Solidity 0.8.28, via IR, optimizer 200 and Shanghai code generation. Initialization ends immediately after the constructor's final initial-state `SSTORE` at PC 276. The external signature-check `STATICCALL` is PC 1089. The `Opened`, first `Impression` and second `Impression` emissions execute `LOG4` at PCs 1272, 1641 and 1992. The residual original execution after that final event installs 4,876 bytes of runtime at 200 gas per byte and performs the constructor's return path. The machine-readable record exposes every checkpoint and arithmetic component. [Gas accounting record](./creation-split.json)
