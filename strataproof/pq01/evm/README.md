# PQ-01 · Robinhood verification gas

This experiment measures the gas to bind the same 49 public research actions to their controllers. Each strategy consumes all 49 ordinals in the original order. The reference strategy verifies one ML-DSA-65 signature per action. The candidate opens three controller-specific Merkle roots and verifies each action’s path. The first action under a root pays for opening it and storing the authorization. Each later action pays to read that authorization. Both strategies pay to consume each ordinal exactly once.

## Evidence

| Run | Per action | Three roots |
| --- | ---: | ---: |
| Signature checks over 49 actions | 49 | 3 |
| Robinhood testnet execution gas, read-only simulations | 702,225,473 | 116,010,175 |
| Robinhood testnet estimated transaction gas, sum of 49 estimates | 713,398,492 | 118,737,194 |
| ABI calldata over 49 calls (bytes) | 282,692 | 42,532 |
| Locally mined transaction gas, Cancun EVM | 707,742,321 | 117,762,473 |
| Largest local transaction | 14,448,648 | 15,799,408 |

The three-root design saved 83.36% of estimated transaction gas on this workload. Opening a root can make an individual transaction more expensive even while the total falls.

The public result contains all 98 simulated calls and 98 estimates, including each instrumented call’s Nitro L2 block and previous block hash. Simulations used the deployed verifier and injected the temporary adapter and per-action pre-state through RPC overrides. A second, sequential local replay checked that both strategies actually reach those states. Execution gas covers the measured method body. Each transaction estimate also includes execution overhead and the node’s data-posting model. Calls and estimates used the provider’s latest state over the recorded interval. Historical priced replay is subject to archive-node access. There are no included Robinhood transactions in this benchmark.

Robinhood chain ID is 46630. The historical Strata verifier at `0xB758993b30a4Ac00dDd45592551a6d35C33388d6` returned true for the original reference signature. The independent local run used the same deployed bytecode, pinned by Keccak-256 `0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f`. The adapter calls its actual `verify(bytes,bytes32,bytes)` entry point. The contract reconstructs FIPS SHA3-256 with the reference kit’s leaf and internal-node domain bytes and canonical JSON.

The adapter uses a frozen manifest binding each ordinal to a controller-key digest and exact serialized action. It stores each consumed ordinal and each approved controller/root pair. The local replay starts both strategies from the same storage snapshot and checks the final bitmap one ordinal at a time. Altered signatures, altered paths, substituted action bytes, use of unopened roots and replayed consumption are rejected.

The benchmark covers authorization and membership at fixture size. Actual finite-right debits, delegation settlement, revocation and expiry need a press policy. This trial neither funds a wallet nor changes any token. Both strategies assume an existing manifest and verifier. Their deployment, manifest installation and administrative lifecycle costs are outside the measured operations. The first artist’s live edition may have a different workload.

## Reproduce

The benchmark uses Node 22+, Python 3 and the pin-checked public reference file `fixture-1207.json` (SHA-256 `1e3b09301b6406924241548e55bd198b8a28b0b40e24a23d6c9b120883ddaf2d`). From a source checkout the fixture is in `../reference/`. The standalone pack also accepts its path as an argument.

```sh
npm ci --ignore-scripts
node prepare.cjs ../reference/fixture-1207.json calls.json
python rpc_measure.py --estimates calls.json robinhood-result.json
python local_replay.py calls.json local-result.json
```

The public script requires only read access to a Robinhood testnet RPC supporting state overrides on `eth_call` and `eth_estimateGas`. The default is the public PublicNode endpoint. Set `RH_TESTNET_RPC` for a different provider. The local replay starts its own loopback Anvil process on an ephemeral port, requires Anvil 1.7.1 for the recorded comparison, and only submits local synthetic transactions. Set `ANVIL_BIN` to the binary path when needed. Set `VERIFIER_HEX` to a text file containing the pinned deployed code for offline replay.

[Robinhood verifier](https://explorer.testnet.chain.robinhood.com/address/0xB758993b30a4Ac00dDd45592551a6d35C33388d6) · [Robinhood RPC documentation](https://docs.robinhood.com/chain/deploy-smart-contracts/)
