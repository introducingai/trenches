# First PQ-01 testnet press adoption

The adoption candidate identifies the exact Robinhood testnet press, prepared-key verifier, credited code, notices, compatibility results and mined benchmark. Its scope is one implementation of PQ-01 on chain 46630. It confers no new authority over artworks, print rights, the verification match or a prize pool.

The packet is **prepared for signature** once both offline checks pass. A signed adoption additionally requires the protocol steward's signature and a public authority checkpoint that was authenticated independently. The studio evidence archivist seals benchmark reports. The press controller signs batch authorizations. Neither role appoints a protocol steward. The independent steward proposed for the prize pool is a separate appointment.

## Review the evidence

Extract the adoption kit. From its repository root run the following with Node 24 linked against OpenSSL 3.5 or newer.

```sh
node pq01/adoption/release/steward.mjs check
python3 pq01/adoption/release/crosscheck.py
```

This reconstructs the manifest from the named files, checks the measured improvement and compatibility gates, recomputes every SHA-256 digest and compares the exact statement bytes. The packet includes the original eight-claim baseline, the published ZKNox and Fireblocks credits and MIT notices, the new press bytecode, the local reference comparison and the block-pinned chain replay. Inspect the verdicts, replay commands and source before signing. The signable artifact is `statement.txt`. Each line is ASCII, in a fixed order, terminated with LF including the last line. The ML-DSA-65 context is empty and the complete statement is the message.

This is sequence 1 of the testnet PQ-01 adoption history. Its previous accepted adoption is explicitly empty. The original PQ-01 deployment remains identified as the benchmark predecessor. This statement supplies evidence for this release alone. To determine a later current head, obtain the latest applicable checkpoint.

## Establish steward authority

The project must designate the protocol steward under its published governance policy. Obtain that designation independently of the downloaded candidate and identify the approved statement and steward public key. The checkpoint below represents a designation scoped to this initial testnet release. The file format is JSON. The key fingerprint is SHA-256 of DER SubjectPublicKeyInfo. The statement digest covers the exact bytes of `statement.txt`.

```json
{
  "schema": "strata.steward-checkpoint/1",
  "releaseId": "strata/pq-01/testnet-press/adoption/1",
  "chainId": 46630,
  "role": "protocol-steward",
  "suite": "ML-DSA-65",
  "previousAdoption": null,
  "statementSha256": "<64 lowercase hex characters>",
  "stewardSpkiSha256": "<64 lowercase hex characters>"
}
```

Publish the exact checkpoint bytes and distribute their SHA-256 fingerprint through the project's independently authenticated authority channel. A verifier needs that trusted fingerprint. A key bundled with the candidate only identifies the key that created a signature.

## Sign and verify

The appointed steward reviews the candidate and checks both fingerprints against the authenticated designation. Use an authorized ML-DSA-65 key in the steward's own signer. For an offline OpenSSL 3.5 file-backed key, the following commands produce a detached binary signature and a public key file. `STEWARD_KEY` is a local key path supplied by its holder.

```sh
openssl pkey -in "$STEWARD_KEY" -pubout -out steward-public.pem
openssl pkey -pubin -in steward-public.pem -outform DER | openssl dgst -sha256
openssl dgst -sha256 pq01/adoption/release/statement.txt
openssl pkeyutl -sign -rawin -inkey "$STEWARD_KEY" \
  -in pq01/adoption/release/statement.txt -out adoption.sig
node pq01/adoption/release/steward.mjs verify checkpoint.json \
  "$TRUSTED_CHECKPOINT_SHA256" steward-public.pem adoption.sig
python3 pq01/adoption/release/crosscheck.py --verify checkpoint.json \
  "$TRUSTED_CHECKPOINT_SHA256" steward-public.pem adoption.sig
```

The JavaScript and Python readers separately check the authority fingerprint, release scope, prior head, public key, exact message and all artifact digests. OpenSSL and Noble independently verify the 3,309-byte ML-DSA-65 signature over those bytes. Publish the verified signature, public key, checkpoint and authenticated checkpoint reference to record adoption. The private key stays with the steward. [Strata working charter](https://strataproof.z3c4.chatgpt.site/proof/matches/charter) · [ML-DSA in OpenSSL](https://docs.openssl.org/3.5/man7/EVP_SIGNATURE-ML-DSA/) · [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final)
