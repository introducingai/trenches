# Witnessed Cut Room prints

The public exhibition can display a classic Meme Surgery winning PNG. The reference receipt records what the holder exhibited and the witness council attested. A reader can authenticate a saved PNG even if the exhibition host moves. To reproduce the pixels one would also need the raster assets, fonts and rendering environment.

This optional ledger is separate from the frozen single-pair Solidity release. It provides no mint or metadata entry point. The specimen’s Trench image follows its original-kit renderer and its Resident image follows its birth portrait. Exhibition files and their URLs live outside both tokens’ metadata. This module has no public deployment in this change.

## Producing a receipt

1. Take a settled Field wall work and a selected submission. Download its recipe and final PNG as raw bytes. Use `prepareWitnessedPrint` to check the archived SHA-256 values, PNG signature, layout schema and kit. Tied winners each have their own submission. The caller supplies the receiving Trench token ID explicitly. The archived Resident edition number and the Trench token ID identify different things.
2. Witnesses independently check the settled battle result, submission, intended Trench, exact recipe and PNG. Sign the EIP-712 `Mark` in the domain `Strata Witnessed Print`, version `1`, with the ledger address and chain ID. The three source IDs are keccak256 of their UTF-8 string forms. The result commitment is the Field’s original 32 bytes. The image and layout hashes use SHA-256 of the exact files.
3. The current Trench holder calls `exhibit` with the original recipe bytes and sorted council approvals. The ledger checks council membership and threshold at the signed epoch. A successful transaction records one receipt per token, battle, round and winning submission. The quorum attests the game outcome. The ledger itself checks the submitted layout bytes, not the offchain ballot or PNG file.

## Reading a receipt

Filter the ledger’s `Witnessed` logs by token ID. The log includes the entire signed mark and verbatim archived recipe bytes. Compute the recipe SHA-256 from those bytes and the image SHA-256 from a retrieved PNG. Hash the typed mark and compare it with both the event digest and `receipt(key)`. The key is keccak256 of ABI-encoded tokenId, battleId, roundId and submissionId. The address and chain must be those of the intended ledger. Event reads require access to historical logs. A matching hash verifies file identity. Display the result as **witnessed**. The NFT’s original-art reader remains independent.

Run `node --test test/witnessed-prints.mjs` from `nft/` for the checked-in four-Resident recording and both specimen metadata paths.
