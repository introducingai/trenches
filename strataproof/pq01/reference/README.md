# PQ-01 public reference replay

A controller authorizes a fixed list of synthetic print actions using either one ML-DSA-65 signature per action or one signed Merkle root per controller. Both public fixtures carry the actions, research public keys, complete signatures and membership paths. `match.py` is the unmodified submitted program. `summary.json` lists file digests, measurements and input provenance.

| Public seed | Actions | Individual signatures | Individual modeled bytes | Root signatures | Root modeled bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1207 | 49 | 49 | 163,856 | 3 | 17,260 |
| 90210 | 50 | 50 | 167,200 | 3 | 17,294 |

The original submission contained seed 1207's signed Merkle entry. The judge regenerated its baseline and both entries for 90210. Both seeds were known to this judge in advance. The original description called 90210 held out during its earlier experiment. The supplied files contain no prior program lock or timed seed-draw receipt for that experiment. The separately frozen and drawn hosted match carries its own evidence.

## Replay without a signing dependency

Run Python 3 and OpenSSL 3.5 or later with its ML-DSA-65 provider in this directory. This path takes public input only.

```sh
python3 -I verify.py
```

The reader re-derives the canonical per-controller action sequence, complete tree for each frozen strategy, item positions and paths. It verifies each distinct signed root using OpenSSL and pure ML-DSA with empty context, checks complete coverage and remeasures the evidence. It also requires rejection of nine negative controls for each entry. The reader and the reference implementation were run by the same studio operator. An independently operated replay needs its own recorded input and output digests.

## Reproduce the original scorer with fresh submissions

```sh
python3 -m venv .venv
.venv/bin/python -m pip install --require-hashes -r requirements.txt
.venv/bin/python -I recheck_reference.py
```

The script regenerates both traces and public keys, signs both strategies again, checks the stored and newly produced entries with the original checker, and compares their scores and four original negative controls. The hashes in `requirements.txt` allow the pure-Python wheel for dilithium-py, the Linux x86-64 wheel for PyCryptodome and their source distributions. PyCryptodome provides the reference generator's AES DRBG. Its synthetic signing keys derive from publicly known seeds and carry no rights. [dilithium-py 1.5.1](https://pypi.org/project/dilithium-py/1.5.1/) · [PyCryptodome 3.23.0](https://pypi.org/project/pycryptodome/3.23.0/)

## Reading the measurements

The original score charges 3,309 bytes for a signature, 32 per root, one per signer tag, two per item and 32 per sibling. These are modeled byte counts. The transport JSON also contains keys, action values, labels and hexadecimal encodings. The reference domain and compact, sorted action JSON are hashed with FIPS SHA3-256. Interior nodes duplicate the last hash at an odd-width level. Each root signature covers the raw 32-byte digest. This packet measures authorization binding and exact coverage of a single fixed trace. It contains no persisted spent-action state, expiry, cancellation, rights balance, chain or contract binding, gas measurement, payout or release adoption. Those properties require separate rules and evidence.

## Replay the first hosted draw

Use the isolated environment above, OpenSSL 3.5+ and the two published SHA-256 pins. The first pin covers the serialized evidence object inside the receipt envelope. The second covers the serialized rules before their own digest field. The checker verifies both, derives every action and public key from the published seed and scores both entries with the original Python judge and the OpenSSL reader.

```sh
RECEIPT_SHA=8424e6178447086aaeb49d54acd832cbc61782d4b66f1d5037f4eb5c073d95af
RULES_SHA=3ceeee610599a2e6beb0ee807dc8eaedc7ad2d71a3df64e24b1a3d909f33cb70
curl -fsS "https://strataproof.z3c4.chatgpt.site/api/proof/pq01/receipts/$RECEIPT_SHA.json" -o receipt.json
curl -fsS https://strataproof.z3c4.chatgpt.site/api/proof/pq01/rules.json -o rules.json
.venv/bin/python -I -B check_hosted.py receipt.json rules.json \
  --receipt-sha256 "$RECEIPT_SHA" --rules-sha256 "$RULES_SHA"
```

The studio observed 56 actions, 56 versus 3 signatures, and 187,264 versus 18,746 modeled bytes. `hosted-crosscheck.json` records its machine-readable result, time, source URLs and operator scope. An outside operator can run the same check and identify its own observation. [Published receipt](https://strataproof.z3c4.chatgpt.site/api/proof/pq01/receipts/8424e6178447086aaeb49d54acd832cbc61782d4b66f1d5037f4eb5c073d95af.json) · [Frozen rules](https://strataproof.z3c4.chatgpt.site/api/proof/pq01/rules.json)
