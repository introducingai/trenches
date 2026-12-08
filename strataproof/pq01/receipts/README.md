# Verify a studio receipt

The studio runs two machines. The hosted research service seals public evidence with its own ML-DSA-65 key. Kyun uses a separately enrolled ML-DSA-65 key to attest to work it reproduces on the studio VM. The [Kyun ledger](/api/proof/pq01/kyun/ml-dsa-65) identifies the machine, the operator, and the action it checked.

## Check a receipt

Open the [receipt index](/api/proof/receipts). Each item has a problem, a source, and a URL for its signature. Open the signature and download the exact response at its `bytesUrl`. A signature covers a fixed message containing the problem-specific domain, the issuer fingerprint, the source path and the SHA-256 digest of the published bytes. Each new problem needs a registered message and a verifier before its receipts can be accepted. The registry excludes private checks.

The hosted evidence key has this raw public-key SHA-256 fingerprint:

```text
1d856f4f7e5bacefb70842b3fe21a2515dc021e83d8b8001b884e0441203b325
```

Download the [verifier](/proof/receipts/verify.mjs), its [message policy](/proof/receipts/policy.mjs), the [release pins](/proof/receipts/pins.json) and the [public issuer key](/proof/receipts/issuer.json) into one directory. Save the signature envelope as `seal.json` and the evidence bytes as `receipt.json`. Run the following with Node linked against OpenSSL 3.5 or later.

```sh
node verify.mjs seal.json receipt.json 1d856f4f7e5bacefb70842b3fe21a2515dc021e83d8b8001b884e0441203b325
```

The archivist signs evidence from a published source. A historical receipt retains its original author, date and level of verification. A successful chain transaction has a separate transaction hash, block and state checks. Authority over an edition, impression or protocol release belongs to the issuer, press controller or release steward specified by that protocol.
