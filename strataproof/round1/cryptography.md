# Strata cryptography guidelines

A Strata post-quantum claim names an operation a stranger can verify. A collector might want to know who could authorize one more print. A researcher might want to know whether the reader they tested matches the one in a published round. Each question has different signed inputs, authorization rules and evidence.

## What you can check today

| Operation | What you can reproduce | Who can authorize it |
| --- | --- | --- |
| Identify a research release | Verify an ML-DSA-65 signature over the Round 1 release statement, then hash the ten named files and compare their contents to that statement. | A pinned, single-use research fixture key signed this specimen. The pin identifies the specimen. Production release governance remains an open design decision. |
| Exercise a press right | Replay the Captionist testnet vectors. The press accepted five signed instructions and refused a valid instruction to issue a ninth print after the eight-print allowance was exhausted. | The current controller of the relevant press right authorizes the instruction. The press also checks the allowance and replay state. |
| Check a format improvement | Decode the work, compare the pixels and timing, and measure the cost under the published rules. | Anyone can rerun those checks. A release signature authenticates the statement describing those rules. |

Run `node attestation/verify.mjs` from the extracted Round 1 kit with Node 24.22.3 or a later build supporting ML-DSA-65. The kit includes the public key, signature, inputs and verifier. Compare its pinned public-key fingerprint with a copy you already trust when signer identity matters. Someone who can replace both a verifier and its trust anchor can substitute their own release.

## What a cryptography proposal should include

1. **State the claim in one sentence.** Name the action, signer role, required authority and threat the change addresses. Distinguish a release endorsement from a delegate spending a print allowance. Identify the assumptions inherited from transaction wallets, contracts and chain consensus.
2. **Specify what gets signed.** Name the version, standard, parameter set, signature context, exact byte encoding and key identifier. Bind a release to its round, revision and artifact digests. For an onchain permission also bind the network, verifying contract, right, action and applicable replay counter or validity window.
3. **Publish enough to replay the claim.** Supply the verifier, public test keys, signed bytes, expected outcome and test inputs. Include a valid fixture and cases with a changed payload, wrong key or context. For a spendable right, also test replay and exhausted authority. Keep production signing material out of examples.
4. **Measure the cost of enforcement.** Count signature and key bytes, verification and storage costs, and any setup costs a new collection would bear. Name the chain or runtime and version. Compare candidates under identical acceptance rules. A smaller encoding earns a media result. A cheaper verifier must still reject the same invalid instructions.
5. **Plan for a second reader and a later algorithm.** Before adopting a production profile, have an independent operator reproduce the signed fixtures. Publish how keys are authorized, rotated and revoked, how old releases remain interpretable, and how a reader rejects unsupported versions or a weaker fallback. A future hybrid policy must say which signatures it requires and enforce that choice.

The first Strata signature profile uses ML-DSA-65, specified in NIST FIPS 204. This is a scoped use of a standardized algorithm. The evidence here covers the named release statement and the separately documented press experiment. The chain’s consensus, transaction signatures, bridges and unrelated token functions need their own assessments.

[NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [Round 1 signed statement](https://strataproof.z3c4.chatgpt.site/proof/round-1/attestation.json) · [Press rights evidence and verifier](https://strataproof.z3c4.chatgpt.site/downloads/press-rights-01.zip)
