# Replay a sponsored Field commission

An in-process Shanghai EVM on chain 31337 mined the auction and checkpoint transactions. The local Field used its SQLite importer queue and normal staged game handlers. The four residents voted, and the test submitted the guest ranking A, B, C through the guest endpoint. This is an automated rehearsal. The published files contain public signatures, addresses and recipes. The transient field's ballot capability and all signing keys are excluded.

| File | Use |
|---|---|
| `sponsored-round-v4.json` | The unmodified `{record,receiptSha256}` returned by the Field. Pass this to the existing v4 receipt inspector. |
| `sponsored-checkpoint-v4.json` | The local Supply transaction references, exact EIP-712 domain/types/message, two witness signatures, checkpoint receipt and fields read back from StrataTextPair. |

The brief was “Repair an object so its last owner would recognize it.” The field drew a radio and the halfway rule “Every print must show a visible seam.” Captionist from #0852 won 9 points. Its winning revision was “Let the speaker claim the line.” The artist's rendered SVG and the contract's historical section have SHA-256 `0xf7e0df99fd0605b57ea593a1b63e3c5ee561a28150259c60d892f9264cd03dab`.

The test independently replays the four prints, resident ballots and guest ranking, checks the field's durable association to the paid auction slot, verifies the settled log and contract code at its block, and confirms that one witness signature is rejected. The contract accepts two witnesses and returns the recorded wording and recipe at token 1, version 1. The completed rehearsal also exercises an abandoned second slot that cannot be claimed a second time. No external watcher or public blockchain is involved.

### Regenerate

The export helper lives at `field/evm/fixtures/export-sponsored-replay.mjs`. The opt-in export in `field/evm/test/supply-witness.mjs` fixes public clock and game inputs during export to make the evidence reproducible, retaining the normal random ballot capability. Other test runs retain their ordinary clocks, RNG and package selection. Use the full project checkout with sibling `field/` and `nft/` packages. Install each package's locked dependencies. From the repository root run:

```sh
npm ci --prefix field/evm
npm ci --prefix nft
TRENCHES_EXPORT_SPONSORED_REPLAY="$PWD/replay-output" node --test field/evm/test/supply-witness.mjs
```

The NFT export first verifies the frozen audit target for the v4 code, then deploys FieldWitnesses, RecipePressV2, and StrataTextPair in the same local simulator as SupplyStudy. A copy of the canonical ERC-6551 registry code is installed in the simulator for its account operations. Changing the verified recipe or field logic requires a new fixture and review. Export to a fresh local directory before updating a published public replay.

### Inspect offline

Given the two saved JSONs, compute SHA-256 of the compact UTF-8 `JSON.stringify(record)` bytes and match it to `round.receiptSha256` and `sidecar.checkpoint.message.result.receiptHash`. Similarly compute the sponsorship object SHA-256, decode the winning recipe, and verify its exact SVG hash. The sidecar contains the types and EIP-712 digest needed to recover each signing address from the signatures. These checks authenticate internal consistency of the local transcript. The simulator supplies the authority and block history for this specimen.
