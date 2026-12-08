# A winning sheet enters the Resident’s sound

The source is the settled four-player recording in field/fixtures/cutroom-replay.json. Its selected Billposter entry, commission edition 3003, places “WHO TOLD YOU?” and “YOU DID.” across two courts. The existing exhibition test retrieves the actual layout and PNG, checks both digests and records the signed Mark. The WAV contains a drawing and a chamber survey. The exhibited meme stays in the game archive.

## What can be reproduced

From nft/, install the project's dependencies and run:

    STRATA_0X_CARRIER_ARCHIVE_OUT=/tmp/billposter node --test test/witnessed-prints.mjs

Python 3 is required. This rehearsal deploys the original pair, council, exhibition ledger and an additional ResidentPracticeStudy to Ganache. The two local witnesses bind the exact receipt and the field maker to the specimen Resident collection and token 1. Edition 3003 identifies the game commission. The token assignment is a rehearsal decision. The test council signs anew; this run demonstrates the transition mechanics for an archived outcome.

Each Matrix is scoped to one Resident and one immutable exhibition ledger. Credit includes both the signed mark digest and the hash of the named field maker. Credit requires a stored receipt and a separately signed attribution under the current epoch, binding the parent and Resident. The contract consumes the battle/round pair once for this Resident. A changed image, an unknown maker substituted after signing, an insufficient quorum and a second credit all fail. The council is trusted for game attribution.

Birth samples follow the eight edges of the first torn poster sheet on the Billposter plate. Its section samples 100 columns across a horizontal transect through the middle of edition 3003’s route. This artistic depth profile uses distance to the walk. The station, present/absent mask, levels and integer coordinates freeze at birth. The asset is a study of the Resident’s material. The hash-pinned definition specifies every PCM sample and envelope field. After the practice, the reader retrieves both depths at the same block, recomputes the layer commitment, and compares the independently calculated audio with the entire Python output. The full WAV is 1.024 seconds.

For a persistent deployment, supply an RPC URL, trusted Matrix address, depth and block hash. From this directory:

    node snapshot.mjs "$RPC_URL" "$MATRIX" 1 "$BLOCK_HASH" > state.json
    python3 encode.py < state.json > resident.wav

The exported JSON captures the input reads at the indicated ephemeral block. An offline reader can check file identity and replay against the snapshot. Online authorization verification requires the matrix, council, ledger and historical block. The reader fetches both definition pages and the rules page from contract code at the same block. Their hashes are checked before using the table. The snapshot carries those exact bytes for offline use. The study has a narrower ABI than the Strata reader. No public-chain deployment is implied.

For a blind implementation, give the reader only definition.json, rules.txt and the two snapshot files with their expected WAV hashes. Ask for both complete RIFF hashes and the decoded maker evidence boundary before sharing the implementations.
