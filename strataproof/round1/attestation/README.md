# Round 1 research-release attestation

A one-time fixture signing key signed the exact corpus, decoding rules and reader used in this edition of Round 1. A reader can change one byte of an input and observe verification fail. This is an offline research specimen. The signature establishes that the holder of the pinned fixture key signed this release statement. Production identity, mint permissions, transaction authorization, settlement and consensus have separate trust rules.

## Replay

From the extracted Round 1 kit, use Node 24.22.3 with an OpenSSL build that supports ML-DSA-65.

```sh
node attestation/verify.mjs
node --test attestation/verify.test.mjs
```

The verifier hashes the ten local files directly. They cover the S1 format and reference encoder/decoder, published RGBA corpus, fourth-clip generator, predictor encoder, reader and scoring manifest, and the fused EVM reader source, deployment images and measurement record. Verification binds the measurement record as published. Independently reproducing its gas figures requires running the EVM experiment. The procedure uses no network, wallets or package downloads.

The signature uses pure ML-DSA-65, as standardized in NIST FIPS 204. The application context is the 33 ASCII bytes of `strata.round1.research-release.v1`. The signed message is the UTF-8 encoding of the statement string in `release-attestation.json`, including its final LF. Node signs the message directly. The text includes the release ID and revision, role, public-key fingerprint, ordered fixed filenames and SHA-256 digests of their exact bytes. JSON envelope formatting sits outside the signed message. [NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [Node crypto](https://nodejs.org/api/crypto.html#cryptoverifyalgorithm-data-key-signature-callback)

The verifier pins the SHA-256 of the DER SubjectPublicKeyInfo to `b09560b2d437df66279400e392b5308c7c7b371f6638736accd326da257c3cff`. The signature occupies 3,309 bytes. Its role is `research-release-fixture`. The one-time key was generated and used in memory. Only the public key and signature are distributed. A verifier obtained with a complete replacement package would need an independently trusted release pin to establish provenance.

The tests exercise changes to message bytes, the purpose context, round, role, revision, signature, signer key, envelope fields and an actual reader file. A valid old signature remains replayable as evidence of that historical edition. Production clients would need separately authenticated key history and a current release policy to decide which edition to accept.

## Independent replay

A pure-Python implementation independently verified the same signature, checked every released file and rejected a changed message and an empty context. To repeat this using the separately installed `dilithium-py` reference implementation, run the following command from the same directory. [Reference implementation used for verification](https://github.com/GiacomoPope/dilithium-py/tree/9a462683e14f00bfde14e7c885569b52253cabc8)

```sh
python3 attestation/crosscheck.py
```
