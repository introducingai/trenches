# One complete photographic file

The Brallier Formation photograph published by the USGS measures 1,607 × 908 pixels. Daniel H. Doctor photographed the folded sandstone, siltstone and shale near Higginsville, West Virginia. This test stores and recovers the entire 739,913-byte public JPEG, including its metadata. Its source record identifies the photograph as public domain. The packaged file is the JPEG distributed by USGS. [USGS source](https://www.usgs.gov/media/images/folded-sandstone-siltstone-and-shale-brallier-formation)

## What token 3001 held

In a fresh local Shanghai EVM, we deployed 31 data contracts. Each has one STOP byte and up to 24,575 bytes of the photograph. We then deployed an ERC-721 with an immutable file description and ordered page index, and minted token 3001. Starting from the token and its contract address, a reader obtained its format, dimensions, total bytes, SHA-256 fingerprint and page count. Both the contract’s readPage calls and direct runtime-bytecode reads produced the complete original JPEG. The same lookup produced the same file after an ordinary NFT transfer.

| Measured operation | Gas |
| --- | ---: |
| Deploy all 31 data contracts | 165,338,977 |
| Deploy index and mint the token | 1,969,104 |
| Complete publication across 32 transactions | 167,308,081 |
| Separate ownership transfer | 55,056 |

These gas figures apply to this local harness and this publication strategy. They exclude public fees, bridge activity and end-user display. A conventional JPEG decoder supplies playback. This file experiment uses ordinary ERC-721 authorization. The separate revision experiment applies a post-quantum signature to the adoption of smaller, pixel-identical photographic derivatives. The file experiment exercises full-file retrieval and has fixed content.

The companion witness experiment reproduces the same token and all 31 pages on local Cancun and Osaka EVMs. The Cancun witness reads and hashes the complete JPEG, verifies an ML-DSA-65 signature binding the file to its token, and records the endorsement after a transfer. The Osaka replay splits the scan and signature verification into separate transactions. Witness costs are reported independently from the original mint above. [Full-file endorsement and replay instructions](auth/README.md)

## Reproduce

From the fullsize directory, install the pinned direct dependencies and run the replay. It launches a disposable in-process chain, verifies the source fingerprint and checks the regenerated evidence against evidence.json. A fresh filesystem can obtain the source from the research kit itself. The test needs no wallet, RPC URL or testnet funds. If the dependencies are already installed in a sibling project, set STRATA_EVM_NODE_MODULES to that project's node_modules path.

```sh
npm install --no-audit --no-fund
npm test
```

The file lookup extension reports ERC-165 interface ID 0x348d4e97. Its three calls are fileInfo(tokenId), pageAt(tokenId, index), and readPage(tokenId, index). Ordinary wallet previews require a client that understands these file calls. Every data page and its transaction, size, checksum and gas receipt are listed in evidence.json. All identities and transaction hashes in that file belong to the disposable local chain.
