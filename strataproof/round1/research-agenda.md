# From contest entries to shared asset capabilities

## Existing foundations

ERC-721 defines token custody and transfer. Its optional metadata interface returns a URI. ERC-20 defines balances, transfers and approvals. A token can therefore retain its existing wallet interface and supply a separate, versioned media or settlement capability. [ERC-721](https://eips.ethereum.org/EIPS/eip-721) · [ERC-20](https://eips.ethereum.org/EIPS/eip-20)

DEAFBEEF’s Chronophotograph reconstruction guide retrieves C source and token parameters from Ethereum, compiles the source locally, and reconstructs raw animation and audio. Existing work already establishes chain-based generative audiovisual preservation. ERC-4804 supplies a standard URI convention for EVM reads. [Chronophotograph](https://www.deafbeef.com/howto_chrono.htm) · [ERC-4804](https://eips.ethereum.org/EIPS/eip-4804)

A viable preservation claim needs an explicit source of available bytes and an execution environment. A published IPFS content identifier binds particular content; nodes and pinning services can retain the bytes. Ethereum blob commitments have a separate availability model, and EVM execution can access the commitment while the blob payload stays outside direct EVM access. Round 1 examines the stronger condition of reconstruction from deployed contract code. [IPFS persistence](https://docs.ipfs.tech/concepts/persistence/) · [EIP-4844](https://eips.ethereum.org/EIPS/eip-4844) · [EIP-170](https://eips.ethereum.org/EIPS/eip-170)

## Next challenge

A sponsor commissions an improvement to one named chain and workload. Contributors use the public training set to find a decoder family and encoder that fit a stated compute and gas ceiling. Before challenge clips are revealed, each contributor commits both programs, their versions and parameters. A separate operator evaluates every entry against the same held-back sample. Possible search families include temporal prediction, learned dictionaries, vector outlines with exact raster residuals, and resumable decoders for random-access playback.

For each submission, publish useful costs separately. The cold-start figure includes every unique decoder or dictionary, data container, contract and deployment actually required. The marginal figure publishes the next asset using an already deployed reader, at the declared reuse count. Charge headers, palettes, indices, metadata, shared tables, per-asset data and distribution calls. Report bytes and EVM gas separately. Measure a full decode and random-access reads, peak memory, output hashes and timing. Hold lossless targets to exact original content; perceptual video or audio quality belongs in an explicitly scored later class.

Set a comparator that integrators might actually choose, including a conventional codec with the cost of its equivalent decoder, a procedural representation where it exists and an external-storage control with its dependency identified. One or more harder, privately prepared clips guard against a solution targeting only the sample. A new technical standard needs a written reader specification, two independent decoders, backward compatibility and a demonstration with an outside collection. An EIP submission can follow independent adoption and review.

The fungible branch can publish separate research problems with fungible invariants. One commission could minimize complete gas for a particular batch-distribution extension, preserving per-recipient final balances, total supply, allowance rules and the expected Transfer-event history. The costs should include deployment and fallback single-transfer routes under a named EVM revision. The asset research does not by itself improve this settlement path.

## Economic design

A collector or issuer benefits from a smaller publication bill, offline recovery or clearer guarantees for the specific asset. The broader chain benefits if independent projects adopt the renderer or equivalent reader. A sponsor who values that improvement can precommit a fixed budget and a measurable acceptance rule. Award the first qualifying improvement after an independent reproduction and a challenge window. Credit the solver and reproducer separately. Paying machines per hash or CPU-hour rewards redundant work without establishing value.

One possible future Strata token mechanism is budgeting and governance over these commissions. Ballots can choose which sponsored problem to fund and which compatible revision to adopt. A verified score remains reproducible independently of those votes. Model cash flows as actual sponsorship and agreed service fees; an improvement released openly creates no automatic project revenue or token demand.

## Post-quantum research

Round 1 ships a verifiable ML-DSA-65 release specimen. A suitable next cryptography round is to reduce the complete cost of checking a batch of signed press instructions while preserving the controller, replay and edition-cap checks for each instruction. Score total published bytes and verification cost against the current press verifier, and reproduce each candidate on withheld valid and invalid batches. See the [Strata cryptography guidelines](cryptography.md) for the scope of the claim and the evidence required for adoption.
