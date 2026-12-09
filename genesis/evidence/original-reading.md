# Robinhood testnet Gen 0 pair 1 • release boundary

Observed 8 Dec 2026. Read-only checks against the official Robinhood testnet explorer REST API on chain 46630. The saved pair proof identifies historical comparison targets. Its values were cross-checked below. No wallet was connected and no transaction signed or sent.

## Findings

- Successful deployment at block 161912956, mint at 161914065, transfer at 161914658. Issuer and initial owner in the transaction history: 0x05E09b56eC91620f9bAB354C573712e446F8eB11.
- The explorer's NFT instance index reports current Trench token 1 holder 0x750F1889A4386Ce3843c107A24cc8879594D7cd5. Resident token 1 belongs to the desk 0xA11d84d6131F1A5b93fb91988466FF08764C027B. Neither address-level record identified a proxy. Index responses are not same-block pinned direct RPC ownership reads.
- All ten data uploads returned success at their expected block numbers. Their calls to the Trench contract append one trench and nine resident data pages. Independently decoding the upload arguments and concatenating each set by index produces the original metadata hashes and SVG hashes in recovered-metadata.json. No WAV or trace hash was among those fields. The explorer's NFT metadata cache was empty; the source for the recovered data is the actual upload calldata.
- Recompiled PairArtCanary at ba563aa5ca311009440786c7e7a0d811343a045f, with its original compilation settings, solc 0.8.30 and OpenZeppelin 5.0.2. The compiled 15,443-byte creation code matches the deployment input verbatim. Its decoded constructor args match the recovered metadata hashes and lengths. The live Trench and Resident runtimes both match the respective compiled runtimes after masking compiler-declared immutable reference ranges. The explorer does not mark the source verified; this local derivation establishes the match independently. See compile-match.json.
- The constructor fixes each expected SHA-256 and size. Only its issuer can append the next required page up to that size, and mint validates the complete hash. A complete cabinet has no further page slot. The Trench tokenURI always reads cabinet 0. The Resident delegates to cabinet 1. There is no revision, renderer or URI setter. Ownership, stewardship or issuer authority cannot replace those original bytes.
- The carrier branch's mint-bindings reader expects a different mint ABI with catalogue(), trenchDesign() and residentDesign(). Its required method calls do not apply to this fixed-pair deployment. The repository's PQ press authorization prototype handles print issuance under specific keys and policy. No reviewed evidence identified an existing revision registry whose authority either original token delegates to.
- An independently produced or address-bound WAV is a derived object. A signed external release identifies the signing authority if its key, domain, policy and revision chain are verified. A separate registry transaction authenticates the record at its own address only, subject to authority and recognition rules. Neither step replaces these originals. A new collection with versioned tokenURI, or a portfolio explicitly resolving recognized companion revisions, would be separate migration or integration work.

## Reproduction anchors

- [Pinned canary source](https://github.com/introducingai/trenches/blob/ba563aa5ca311009440786c7e7a0d811343a045f/nft/rehearsal/testnet/PairArtCanary.sol)
- [Official deployment receipt](https://explorer.testnet.chain.robinhood.com/api/v2/transactions/0xb8674df371fe4577f2114dddfe7f23c82ed0edf981ea364d413724cab2aa396e)
- [Official mint receipt](https://explorer.testnet.chain.robinhood.com/api/v2/transactions/0x1442c1ce5ff0ce297ef9b62469e2ff05da51e9ff3f736d6b017083e3e208b8cd)
- [Official transfer receipt](https://explorer.testnet.chain.robinhood.com/api/v2/transactions/0x53687ba480b1273bd31829be1a5156b9d7bf7a5c418a3fb044f478b1ecd1b5b4)
- [Trench runtime](https://explorer.testnet.chain.robinhood.com/api/v2/smart-contracts/0x49Ca694b9965857639236278bC3c0794b80BA3a3) and [Resident runtime](https://explorer.testnet.chain.robinhood.com/api/v2/smart-contracts/0xc5b604E5f43888f2Ad4c4Da0F2A20Ac2006d77AA).
