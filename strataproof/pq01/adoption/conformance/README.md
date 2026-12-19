# PQ-01 verifier adoption checks

## Reproduce the mined benchmark

From the StrataProof source directory or extracted kit, install the existing pinned ethers dependency. Run the checker with Node 24 and OpenSSL 3.5 or later.

```sh
npm ci --prefix pq01/press --ignore-scripts
node pq01/adoption/conformance/verify.mjs > /tmp/pq01-chain-replay.json
diff -u pq01/adoption/conformance/robinhood.json /tmp/pq01-chain-replay.json
```

The checker uses Robinhood Chain Testnet (46630). To use an archive RPC that retains the benchmark blocks, set `RH_TESTNET_RPC`. The endpoint must support canonical block-hash selectors for state reads and `eth_simulateV1` with a historical parent and timestamp override. Every RPC call is read-only. The eleven receipt rows are actual mined transactions. Key availability and press state come from separate block-pinned reads.

The checker reconstructs the controller digest from calldata, verifies the signature through Node’s OpenSSL implementation, checks each Merkle path and impression event, and checks the spent mask and all eight recipients at the last claim block. It also verifies the pinned bytecode of the press, the adapter, the upstream verifier and its Keccak helper.

The signed cap control uses a separate one-leaf authorization for impression 17 against the deployed cap of 16. Its validity window had ended when its signature was disclosed. The replay uses the canonical post-claim state and simulates a block inside that historical window. In that simulation the additional authorized root opens and its claim reverts with `impression`. The re-read state still has eight issued impressions and an unclaimed position for that auxiliary root. The transactions in this diagnostic are simulated and carry no benchmark gas weight.

## Reproduce the differential press tests

```sh
ANVIL_BIN=anvil node pq01/adoption/conformance/local.mjs > /tmp/pq01-policy-replay.json
diff -u pq01/adoption/conformance/local.json /tmp/pq01-policy-replay.json
```

Anvil must support the Osaka hardfork. The script starts a private loopback node, uses a public deterministic fixture key and runs the original and adopted press through the same calls. It installs the compiled verifier stack at the same testnet addresses in local state and checks each runtime against its deployment hash. All fourteen published original refusal cases are among the twenty matched refusals. The local checks include a saturated cap-eight edition refusing the ninth number under a correctly signed fresh batch, duplicate claims, altered recipients, expiry at the exact deadline, signed epoch revocation, wrong keys, instance binding and release binding. One setup serves multiple roots and press instances under the candidate. The local cap-sixteen fixture permits number nine and rejects seventeen.
