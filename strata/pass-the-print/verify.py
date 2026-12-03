#!/usr/bin/env python3
"""Independently verify one Pass the Print handoff using Python 3 and OpenSSL 3.5+."""

import argparse
import base64
import binascii
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path


class Rejected(ValueError):
    """The supplied evidence does not meet the rehearsal profile."""


def require(condition, explanation):
    if not condition:
        raise Rejected(explanation)


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def unique_members(pairs):
    result = {}
    for name, value in pairs:
        require(name not in result, f"duplicate JSON member {name!r}")
        result[name] = value
    return result


def parse_record(raw):
    value = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_members)
    require(type(value) is dict, "expected a JSON object")
    return value


def public_key(text, algorithm):
    require(isinstance(text, str), "invalid public-key encoding")
    require(text.isascii(), "public key must be ASCII base64")
    der = base64.b64decode(text, validate=True)
    require(base64.b64encode(der).decode("ascii") == text, "noncanonical public key")
    # Canonical SPKI envelopes for (named-curve, uncompressed) P-256 and ML-DSA-65.
    # The prefix checks include the AlgorithmIdentifier, BIT STRING size and unused bits.
    encodings = {
        "P-256": (91, "3059301306072a8648ce3d020106082a8648ce3d03010703420004"),
        "ML-DSA-65": (1974, "308207b2300b0609608648016503040312038207a100"),
    }
    length, prefix = encodings[algorithm]
    require(len(der) == length and der.startswith(bytes.fromhex(prefix)),
            f"public key is not canonical {algorithm} SPKI")
    return der


def ecdsa_der(raw):
    """Convert fixed P-256 r||s into the DER ECDSA signature required by OpenSSL."""
    require(len(raw) == 64, "wrong P-256 signature length")

    def integer(half):
        significant = half.lstrip(b"\0") or b"\0"
        if significant[0] & 0x80:
            significant = b"\0" + significant
        return bytes([2, len(significant)]) + significant

    body = integer(raw[:32]) + integer(raw[32:])
    return bytes([0x30, len(body)]) + body


def signature_matches(tmp, key, message, signature, algorithm):
    if algorithm == "ML-DSA-65":
        if len(signature) != 3309:
            return False
    else:
        if len(signature) != 64:
            return False
        signature = ecdsa_der(signature)
    public = tmp / "key.der"
    document = tmp / "signed-bytes"
    seal = tmp / "signature"
    public.write_bytes(key)
    document.write_bytes(message)
    seal.write_bytes(signature)
    args = ["openssl", "pkeyutl", "-verify", "-rawin", "-pubin", "-inkey",
            str(public), "-keyform", "DER", "-sigfile", str(seal), "-in", str(document)]
    if algorithm == "P-256":
        args.extend(["-digest", "sha256"])
    result = subprocess.run(args, capture_output=True)
    return result.returncode == 0


WORK = "strata:captionist:0852:print-rehearsal"
ORIGINAL = "f7e0df99fd0605b57ea593a1b63e3c5ee561a28150259c60d892f9264cd03dab"


def expect_exact_json(raw, ordered_record):
    canonical = json.dumps(ordered_record, separators=(",", ":"), ensure_ascii=True)
    require(raw == (canonical + "\n").encode("ascii"),
            f"unexpected fields, references or encoding in {ordered_record['type']}")


def verify(bundle, pin, candidate, tmp):
    checkpoint = (bundle / "checkpoint.json").read_bytes()
    require(sha256(checkpoint) == pin, "checkpoint conflicts with supplied fingerprint")
    fields = parse_record(checkpoint)
    require("legacySpki" in fields and "successorSpki" in fields, "missing public key")
    expect_exact_json(checkpoint, {
        "type": "strata.print.checkpoint.v1", "work": WORK, "epoch": 0,
        "originalSha256": ORIGINAL, "legacyAlgorithm": "ECDSA-P256-SHA256",
        "legacySpki": fields["legacySpki"], "successorAlgorithm": "ML-DSA-65",
        "successorSpki": fields["successorSpki"],
        "policy": "both-for-handoff;successor-only-for-revision-1",
    })
    require(sha256((bundle / "original.svg").read_bytes()) == ORIGINAL,
            "historical SVG conflicts with archived fingerprint")
    old = public_key(fields["legacySpki"], "P-256")
    new = public_key(fields["successorSpki"], "ML-DSA-65")

    handoff = (bundle / "handoff.json").read_bytes()
    expect_exact_json(handoff, {
        "type": "strata.print.handoff.v1", "work": WORK, "checkpointSha256": pin,
        "epoch": 1, "policy": "successor-only-for-revision-1",
    })
    handoff_message = b"strata/pass-the-print/handoff/v1\n" + handoff
    require(signature_matches(tmp, old, handoff_message,
                              (bundle / "handoff.old.sig").read_bytes(), "P-256"),
            "legacy key did not authorize handoff")
    require(signature_matches(tmp, new, handoff_message,
                              (bundle / "handoff.new.sig").read_bytes(), "ML-DSA-65"),
            "successor key did not authorize handoff")

    revision = (bundle / "revision.json").read_bytes()
    revision_hash = sha256((bundle / "revision.svg").read_bytes())
    expect_exact_json(revision, {
        "type": "strata.print.revision.v1", "work": WORK, "handoffSha256": sha256(handoff),
        "epoch": 1, "revision": 1, "baseSvgSha256": ORIGINAL, "svgSha256": revision_hash,
    })
    revision_message = b"strata/pass-the-print/revision/v1\n" + revision
    signature = (bundle / f"candidate-{candidate}.sig").read_bytes()
    if signature_matches(tmp, new, revision_message, signature, "ML-DSA-65"):
        return revision_hash
    if signature_matches(tmp, old, revision_message, signature, "P-256"):
        raise Rejected("signature verifies under the retired key only")
    raise Rejected("no valid successor signature")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle", type=Path, help="unpacked public fixture directory")
    parser.add_argument("checkpoint", help="independently supplied checkpoint SHA-256")
    parser.add_argument("candidate", choices=["a", "b"])
    args = parser.parse_args()
    if re.fullmatch("[0-9a-f]{64}", args.checkpoint) is None:
        parser.error("checkpoint must be a lowercase 64-character hexadecimal digest")
    try:
        available = subprocess.run(["openssl", "list", "-signature-algorithms"],
                                   capture_output=True, check=True)
        if b"ML-DSA-65" not in available.stdout:
            print("Unavailable: OpenSSL requires ML-DSA-65 support.", file=sys.stderr)
            return 2
        with tempfile.TemporaryDirectory() as directory:
            digest = verify(args.bundle, args.checkpoint, args.candidate, Path(directory))
    except (Rejected, UnicodeError, json.JSONDecodeError, binascii.Error) as error:
        print(f"Rejected candidate {args.candidate}: {error}", file=sys.stderr)
        return 1
    except (OSError, subprocess.CalledProcessError) as error:
        print(f"Unavailable: {error}", file=sys.stderr)
        return 2
    print(f"Accepted candidate {args.candidate}. Revision SVG SHA-256 {digest}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
