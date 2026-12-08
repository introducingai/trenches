# Strata
## A reader protocol for replayable editions
The Trenches by Mr G · Technical whitepaper · Revised discussion draft 0.2 · 1 December 2026

### What survives a change?
In The Trenches, a Resident makes a print in response to a brief. Its host Trench can exhibit the winning sheet. A collector who arrives later may want to see the room before the print, identify who made it, or hear what changed in the Resident after the win. A marketplace thumbnail answers only the first-order question of what the collection displays today.

Strata proposes an address for each state of a work: chain, collection, token and depth. At that address a reader can retrieve the output, recover its instructions, and check how the collection accepted it. The chain establishes the order of accepted statements. A council can attest to a game result. Judging whether the round was fair still requires evidence from the game.

### The edition and its history
**Ground** is the work at birth. It commits the rights statement, authorization policy, rendering instructions, initial recipe and output. **Stratum** is one accepted change. Each stratum names its parent. **Matrix** is that ordered history for one token. **Section** is the work expressed at a chosen depth. A **press** is the versioned procedure that turns a recipe into the exact bytes of a section.

A Trench and its Resident have separate identities. The Trench can transfer while earlier prints keep their attribution. A Resident can acquire a practice that affects its own sound. A collection selects custody and participation rules when it issues the pair. The read protocol also applies to works with a single token, a single artist and no game.

### Three claims a collector can check
| Claim | Evidence required | What a reader can say |
|---|---|---|
| Recorded | Retrieved bytes match a commitment anchored to an identified record. | This copy matches the recorded file. |
| Replayed | A specified implementation runs the pinned definition and matches the canonical output bytes. | This output was regenerated exactly. Name the implementation and its author. |
| Witnessed | Signatures meet the policy and the authorized roster and threshold at acceptance. | These authorized witnesses attested this statement. |

These claims can coexist. A retrieved raster PNG that matches a verified council receipt is Recorded and Witnessed. Replay requires regenerating the PNG from the preserved dependencies. With the PNG missing, the receipt can remain Witnessed while file availability is unknown. List each claim for the particular output and depth. A recipe, PNG and sound carrier can have different evidence.

The Billposter rehearsal uses two council members and requires both signatures. The local test harness creates and controls both signing keys. They represent one operator in this experiment. Production key custodians and governance remain to be designated and published. Readers must resolve the roster and threshold that applied when each statement was accepted.

## Reading a historical section
### Discovery and retrieval
The Strata-1 historical reader draft 0.3 exposes five calls. Discover interface 0x1474acd6 through ERC-165 and check readerRevision against Keccak-256 of the UTF-8 label strata/reader/0.3. Select one finalized block and keep its hash with the result. An older deployment can require a different decoder.

**groundOf(token)** returns the birth fields and commitment. **stateHead(token)** gives the latest depth and commitment. **layerAt(token, depth)** returns the parent and the inputs to a later commitment, including the maker, authorizer and posting caller. **partAt(token, depth, part, offset, limit)** pages through the corresponding bytes. Depth zero is read through groundOf.

Part 0 is the recipe. Part 1 is the emitted section. Part 2 describes the press. Parts 3 and 4 carry rights and authorization policy. Parts 5 and 6 supply the dependency manifest and press definition. These last two let a reader recover what a profile name meant when the layer was accepted.

### Verification procedure
1. Read Ground and recompute its domain-tagged commitment. Walk from Ground to the selected depth, checking that every parent equals the preceding commitment. Compare the final commitment with the head if reading the latest state.
2. Hash the raw parts with SHA-256. Reconstruct each commitment with Ethereum Keccak-256 over standard Solidity ABI encoding, including chain, collection and token. The layer also commits depth, action digest, expression and evidence hashes, grantor, posting caller and maker. The linked ABI specification fixes every field and its order.
3. Decode the descriptor. Check the renderer and dependency runtime bytecode against the declared Keccak hashes. Select a known press by profile key and definition SHA-256. Run it on the recipe and compare exact output bytes with the section. Preserve “unsupported definition” or “missing inputs” when replay cannot complete.
4. Verify authorization separately. Resolve the relevant policy and signer set at acceptance, check quorum and signed domain, and distinguish the credited maker from whoever paid gas. A writer must reject a stale parent or a consumed action digest. A reader can verify the hash chain even when witness evidence is incomplete.

## The sound carrier
### One signal, two readings
Strata 0x Carrier, the Cryptographic Synesthetic Carrier, gives an edition an audible and visible expression. Send its stereo channels to speakers to hear the loop. Plot the left sample as x and the right as y to trace the work. A founder can carry a body outline or a route through an apparatus. Billposter carries the torn edge of a pasted sheet. The visual trace and the sound share the same samples.

The lite study packs 512 stereo frames at 48 kHz into a 2,092-byte PCM WAV. Graft and Lobo each have a birth trace and a trace after one practice. In the full Billposter study, a second signal encodes 100 columns across commission edition 3003. The row and station stay fixed at birth. An accepted practice adds a harmonic. The full file uses twelve blocks of 4,096 frames, lasting 1.024 seconds.

### Following one win
Billposter’s recorded entry placed “WHO TOLD YOU?” and “YOU DID.” across two courts. The rehearsal retrieved the winning layout and PNG and checked their SHA-256 digests. The exhibition ledger accepted a signed mark identifying the host token, battle, round and submission. That mark has no Resident ID. A second council attestation therefore bound the receipt, maker and current Resident head to the specimen Resident. The contract allowed one credit for that round.

At the resulting block, a reader recovered the birth inputs, rules and integer sine table from the local EVM. The same implementation team wrote the Python encoder and JavaScript verifier. Python emitted the complete WAV at each depth, and JavaScript checked every sample, descriptor copy and chunk. This cross-language check is complete. A blind implementation by an unrelated author remains open. The archive descriptor binds the Resident asset key, definition digest, selected head and semantic content hash. Generating the full archive after the layer exists avoids making its commitment depend on its own file hash.

### What the proof establishes
The archived game entry existed. Its mapping to specimen token 1 was a local rehearsal decision. Both WAVs reproduced from the local chain reads. The meme imagery remains an exhibition asset whose saved bytes can be checked against its receipt. The original-art NFT preview and the Resident sound can be read independently of that PNG. The Billposter study has its own ABI and encoding revision.

## Compatibility and evolution
### Ownership, market display and hooks
ERC-721 supplies token ownership and metadata access. ERC-5192 exposes a Resident transfer lock. ERC-4906 lets a collection signal that a current preview changed. An ERC-6551 token-bound account can hold a house Resident where that custody profile is chosen. ERC-20 brief sponsorship is a Trenches game mechanism. A historical reader needs no auction, storefront or fungible token to replay a section.

A work can permit future practices or presses through its Ground policy. A collection adopting a new press must identify the exact definition and dependencies at the adoption depth, preserve prior definitions, and keep earlier sections readable. Accountability requires the action, grant and policy in effect at acceptance. A mutable URL, silently replaced renderer or current council roster alone cannot establish that history.

### Implementation status
**Historical reader.** Draft 0.3 publishes the ABI, errors and vectors. An external reader reproduced its offline examples. The legacy Captionist checkpoint has its own signing domain and encoding. Its 109-byte recipe reproduces a 3,450-byte SVG under the winning-print definition.

**Chain studies.** The Robinhood Trench and Resident canaries exercise NFT display. The historical print, founder WAVs and full Billposter transition have separate local evidence. Public-chain replay of the full Billposter carrier and a blind external implementation of that archive profile remain open. Strata-1 is a proposed interface with no assigned ERC number.

### Public implementation references
[Strata-1 historical reader 0.3 · public ABI and commitment specification](https://strata-market.z3c4.chatgpt.site/papers/reader-spec-0.3.html)

[Strata 0x Carrier profile and archive encoding reference](https://strata-market.z3c4.chatgpt.site/papers/references.html)

[Artist guide](https://strata-market.z3c4.chatgpt.site/papers/artist-guide.html) · [Developer handoff](https://strata-market.z3c4.chatgpt.site/papers/developer-handoff.html)

[ERC-4906 metadata updates](https://eips.ethereum.org/EIPS/eip-4906) · [ERC-5192 locked tokens](https://eips.ethereum.org/EIPS/eip-5192) · [ERC-6551 token-bound accounts](https://eips.ethereum.org/EIPS/eip-6551)
