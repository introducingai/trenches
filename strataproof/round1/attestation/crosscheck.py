"""Recheck the research signature using the public dilithium-py reference implementation."""
import base64
import hashlib
import json
from pathlib import Path

from dilithium_py.ml_dsa import ML_DSA_65

HERE = Path(__file__).resolve().parent
KEY_PIN = "b09560b2d437df66279400e392b5308c7c7b371f6638736accd326da257c3cff"
CONTEXT = b"strata.round1.research-release.v1"
# The project's press reader uses the same fixed DER SubjectPublicKeyInfo prefix.
# Algorithm OID 2.16.840.1.101.3.4.3.18, followed by a 1952-byte public key.
SPKI_PREFIX = bytes.fromhex("308207b2300b0609608648016503040312038207a100")
FILES = (
    "science/S1.md", "science/round-one.mjs", "bench/work-fixtures.json",
    "lab/holdout.mjs", "lab/predictor-engine.mjs", "lab/predictor-reader.mjs",
    "lab/predictors.json", "evm/fused/FusedMotion.sol",
    "evm/fused/fused-deployments.json", "evm/fused/fused-evidence.json",
)


def main():
    data = json.loads((HERE / "release-attestation.json").read_bytes())
    if data["profile"] != "strata.research-release-attestation/1" or data["context"].encode() != CONTEXT:
        raise ValueError("Unexpected attestation domain")
    spki = base64.b64decode(data["publicKeySpkiDerBase64"], validate=True)
    if hashlib.sha256(spki).hexdigest() != KEY_PIN or not spki.startswith(SPKI_PREFIX):
        raise ValueError("Unexpected fixture key")
    public_key = spki[len(SPKI_PREFIX):]
    sig = base64.b64decode(data["signatureBase64"], validate=True)
    if len(public_key) != 1952 or len(sig) != 3309:
        raise ValueError("Unexpected key or signature length")
    lines = [
        "STRATA-RESEARCH-RELEASE/1", "algorithm ML-DSA-65", "role research-release-fixture",
        "round strata/round-1/chain-native-motion/1", "revision 1", "public-key-spki-sha256 " + KEY_PIN,
    ]
    for path in FILES:
        digest = hashlib.sha256((HERE.parent / path).read_bytes()).hexdigest()
        lines.append(f"sha256 {digest}  {path}")
    message = ("\n".join(lines) + "\n").encode()
    if data["statement"].encode() != message:
        raise ValueError("Local file digests or scope differ")
    if not ML_DSA_65.verify(public_key, message, sig, ctx=CONTEXT):
        raise ValueError("Invalid signature")
    if ML_DSA_65.verify(public_key, message, sig, ctx=b"") or ML_DSA_65.verify(public_key, message + b"x", sig, ctx=CONTEXT):
        raise ValueError("Negative control accepted")
    print("Independent ML-DSA-65 replay passed for 10 files. Altered context and message rejected.")


if __name__ == "__main__":
    main()
