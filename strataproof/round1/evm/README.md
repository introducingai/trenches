# Reconstruct an animation from deployed code

Each clip is an immutable Shanghai-EVM test contract. Its runtime includes the entire motion packet, palette, dimensions, timing and decoder. Calling `rgba()` reconstructs every RGBA frame from that address alone. A player reads dimensions, frame count and frames per second from `packet()` and presents the frames. The exposed `frame(i)` also returns one indexed frame as RGBA. This simple reader decodes the full index stream even when reading a single frame. Seeking efficiently is a candidate for a later round.

The three motion specimens each have 12 frames at 32 × 24 pixels and 8 frames per second, with eight opaque colors. A full read is 36,864 RGBA bytes per specimen. These test cases preserve exact colors and timing. Sound, high-resolution film, general binary data, marketplace support, token issuance and production chain fees are separate evaluations.

## Replay without a compiler

The `challenger-deployments.json` archive contains deployable local creation bytecode, the public ABI, expected runtime code hashes and expected RGBA digests. The `search-deployments.json` archive contains the bounded-search reference entry in the same format. On a machine with Node and the specified npm packages installed:

```sh
cd evm
npm install --no-save --ignore-scripts
node replay.cjs challenger-deployments.json
```

The replay uses an ephemeral in-process blockchain and no public RPC, funded wallet, hosted media or external encoder. Package setup needs the listed packages available from a registry or cache. The benchmark and replay use ethers 6.15.0 and Ganache 7.9.2.

## Reproduce the benchmark

```sh
node measure.cjs ../science/round-one.mjs evidence.json ../compute/in-house-entry.json
```

The final argument accepts a complete alternative S1 entry JSON. First the public reference validator checks that entry against the frozen corpus. For each strategy the script recompiles the independent Solidity reader using solc 0.8.30, constructs and submits one local creation transaction per clip, and compares a fresh full RGBA read with the frozen corpus. It tests a random-access frame and seven malformed S1 packets. The script saves per-clip results, packet and runtime hashes, deployment gas, read measurements and per-frame digests. It also produces two standalone bytecode archives. Set `STRATA_EVM_NODE_MODULES` to a preinstalled dependencies directory if using an offline toolchain.

| Strategy | Data representation |
| --- | --- |
| raw | One byte per palette index, plus metadata and palette |
| packed3 | Exactly three bits per palette index, plus metadata and palette |
| literal | S1 literal blocks of up to 64 pixels |
| starter | S1 greedy baseline |
| search | S1 bounded search reference |
| challenger | Independent solver's submitted S1 packet |

The public contest score counts complete S1 packet bytes. The EVM benchmark adds the decoder and length suffix for **each** independent clip. It counts repeated decoder copies, even when the code hash is identical. The local Shanghai deployment gas includes transaction and initcode charges plus runtime code deposit. Read gas reports measured cold-account `STATICCALL` consumption, including copying its ABI return to the caller in a local instrument. Readers need no measuring instrument for playback. An 18-deployment comparison over this tiny corpus measures a concrete engineering tradeoff. Scaling needs additional error-free tests on larger assets, random-access reads, multi-contract chunking and real network economics.

### Runtime layout

The code is the Solidity runtime followed by the packet and a two-byte big-endian packet length. A 15-byte constructor stores the exact runtime. The decoder uses `CODECOPY` on its own address's code. SHA-256 authenticates the returned RGBA buffer in the external checker. The EVM `keccak256` hash identifies the exact independent decoder and packet together.
