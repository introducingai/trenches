"""Independent verifier for Strata's photographic evidence continuity fixture."""
import argparse
import base64
import copy
from hashlib import sha256, sha384
from importlib.metadata import version
import json
from pathlib import Path
import re

from dilithium_py.ml_dsa import ML_DSA_65


HERE = Path(__file__).resolve().parent
ROUND = HERE.parent
PROFILE = "strata.still.continuity.v1"
SUITE = "ML-DSA-65"
FIELDS = (
    "profile", "action", "suite", "chainId", "collection", "tokenId", "legacyHead",
    "pixelSha256", "width", "height", "seq", "epoch", "parent", "signer", "successor",
    "rgbSha384", "jpegSha384", "evidenceSha384",
)
ZERO = "0" * 96
# Public revision 1 for Channel Islands in the earlier still-image profile.
LEGACY_HEAD = "abb140c65ef7958ffda28e9c561ca8d7b483836307d3d2cfacdcabd9277eff04"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def no_duplicates(pairs):
    obj = {}
    for key, value in pairs:
        require(key not in obj, "duplicate JSON member")
        obj[key] = value
    return obj


def load(path):
    def integer(text):
        require(text != "-0", "negative zero")
        return int(text)
    return json.loads(path.read_bytes(), object_pairs_hook=no_duplicates, parse_int=integer)


def shape(obj, fields):
    require(type(obj) is dict and set(obj) == set(fields), "unexpected fields")


def hash_id(value):
    return type(value) is str and re.fullmatch(r"[0-9a-f]{96}", value) is not None


def binary(value, size):
    require(type(value) is str and len(value) == 4 * ((size + 2) // 3), "base64 size")
    raw = base64.b64decode(value, validate=True)
    require(len(raw) == size and base64.b64encode(raw).decode() == value, "base64 encoding")
    return raw


def frame(data):
    return len(data).to_bytes(4, "big") + data


def legacy_context(rgb):
    prior = load(ROUND / "profile" / "revisions.json")
    asset, = [item for item in prior["assets"] if item["id"] == "channel-islands"]
    spki = binary(prior["authority"]["publicKeySpkiBase64"], 1974)
    require(spki[:22].hex() == "308207b2300b0609608648016503040312038207a100", "legacy SPKI")
    key = spki[22:]
    key_id = sha256(key).hexdigest()
    require(key_id == "e3d4359a83140a785e6d9d1a8bc1597e726d11b88d08c7a55550009d139c0a9c",
            "legacy research key")
    tag = sha256(b"strata.still.representation-issuer.v1").digest()
    evidence = frame(b"strata.still.signed-evidence.v1")
    previous = "0" * 64
    digest = sha256(rgb).hexdigest()
    reader = (ROUND / "codec" / "reader.mjs").read_bytes()
    for i, entry in enumerate(asset["revisions"]):
        c = entry["claim"]
        require(c["revision"] == i and c["parent"] == previous and c["keyId"] == key_id,
                "legacy history")
        require(digest == c["pixelSha256"] and len(rgb) == 3 * c["width"] * c["height"],
                "historical RGB identity")
        require(sha256(reader).hexdigest() == c["readerSha256"] and len(reader) == c["readerBytes"],
                "legacy reader")
        packet_path = (ROUND / "codec" / entry["packetPath"]).resolve()
        require(packet_path.parent == (ROUND / "codec" / "packets").resolve(), "legacy packet path")
        packet = packet_path.read_bytes()
        require(sha256(packet).hexdigest() == c["packetSha256"] and len(packet) == c["packetBytes"],
                "legacy packet")
        def uint(n):
            return int(n).to_bytes(32, "big")
        abi = b"".join((tag, uint(c["chainId"]), uint(int(c["collection"], 16)), uint(c["tokenId"]),
                        uint(c["revision"]), bytes.fromhex(c["parent"]), uint(c["width"]), uint(c["height"]),
                        bytes.fromhex(digest), bytes.fromhex(c["packetSha256"]), uint(c["packetBytes"]),
                        bytes.fromhex(c["readerSha256"]), uint(c["readerBytes"]), bytes.fromhex(key_id)))
        message = sha256(abi).digest()
        signature = binary(entry["signatureBase64"], 3309)
        require(entry["claimSha256"] == message.hex() and ML_DSA_65.verify(key, message, signature),
                "legacy signature")
        evidence += frame(b"".join(map(frame, (b"legacy", key, abi, signature))))
        previous = message.hex()
    require(previous == LEGACY_HEAD, "unexpected historical head")
    scope = {"profile": PROFILE, "suite": SUITE, "chainId": c["chainId"],
             "collection": c["collection"], "tokenId": c["tokenId"],
             "legacyHead": LEGACY_HEAD, "pixelSha256": digest, "width": c["width"], "height": c["height"]}
    return scope, evidence


def verify(book, root, head, scope, legacy_evidence, rgb, jpeg):
    require(hash_id(root) and hash_id(head), "trusted checkpoints must be SHA-384 hex")
    shape(book, ("profile", "keys", "records"))
    require(book["profile"] == PROFILE, "unknown profile")
    keys = {}
    require(type(book["keys"]) is list and 0 < len(book["keys"]) <= 256, "key directory")
    for entry in book["keys"]:
        shape(entry, ("id", "rawBase64"))
        pk = binary(entry["rawBase64"], 1952)
        fingerprint = sha384(pk).hexdigest()
        require(fingerprint == entry["id"] and fingerprint not in keys, "key fingerprint")
        keys[fingerprint] = pk

    evidence = sha384(legacy_evidence)
    parent, active, epoch = ZERO, root, 0
    used = {root}
    require(type(book["records"]) is list and 0 < len(book["records"]) <= 4096, "history length")
    for seq, entry in enumerate(book["records"]):
        shape(entry, ("claim", "signatures"))
        c = entry["claim"]
        shape(c, FIELDS)
        for name, expected in scope.items():
            require(type(c[name]) is type(expected) and c[name] == expected, "changed " + name)
        require(type(c["seq"]) is int and c["seq"] == seq, "invalid sequence")
        require(c["parent"] == parent, "broken parent")
        require(c["signer"] == active and active in keys, "inactive signer")
        action = c["action"]
        require(action == "open" if seq == 0 else action in ("rotate", "renew"), "invalid action")
        signers = [active]
        if action == "rotate":
            successor = c["successor"]
            require(hash_id(successor) and successor in keys and successor not in used, "invalid successor")
            signers.append(successor)
            epoch += 1
        else:
            require(c["successor"] == "", "unexpected successor")
        require(type(c["epoch"]) is int and c["epoch"] == epoch, "invalid key epoch")
        if action == "renew":
            require(c["rgbSha384"] == sha384(rgb).hexdigest(), "RGB digest")
            require(c["jpegSha384"] == sha384(jpeg).hexdigest(), "JPEG digest")
            require(c["evidenceSha384"] == evidence.hexdigest(), "prior signed evidence digest")
        else:
            require(c["rgbSha384"] == c["jpegSha384"] == c["evidenceSha384"] == "",
                    "unexpected renewal digest")
        # All string fields have been constrained to ASCII tokens, digests or constants.
        canonical = "".join(str(c[k]) + "\n" for k in FIELDS).encode("ascii")
        message = sha384(canonical).digest()
        signatures = entry["signatures"]
        require(type(signatures) is list and len(signatures) == len(signers), "signature count")
        packet = frame(b"continuity") + frame(canonical)
        for signer, signature in zip(signers, signatures, strict=True):
            raw_signature = binary(signature, 3309)
            packet += frame(keys[signer]) + frame(raw_signature)
            require(ML_DSA_65.verify(keys[signer], message, raw_signature, ctx=b""),
                    "invalid ML-DSA-65 signature")
        if action == "rotate":
            active = successor
            used.add(successor)
        evidence.update(frame(packet))
        parent = message.hex()
    require(parent == head, "head differs from trusted current head")
    require(set(keys) == used, "unused public key")
    return len(book["records"])


def negative_controls(book, root, head, scope, legacy_evidence, rgb, jpeg):
    def rejects(label, altered, expected, pinned_root=root, pinned_head=head, image=jpeg,
                proof=legacy_evidence, pixels=rgb):
        try:
            verify(altered, pinned_root, pinned_head, scope, proof, pixels, image)
        except ValueError as exc:
            require(expected in str(exc), f"{label} failed for unintended reason: {exc}")
            return
        raise AssertionError(f"accepted negative control: {label}")

    stale = copy.deepcopy(book)
    stale["records"].pop()
    rejects("valid historical prefix", stale, "trusted current head")
    rejects("substituted current head", book, "trusted current head", pinned_head=ZERO)
    rejects("substituted authority", book, "inactive signer", pinned_root=ZERO)
    rejects("changed reference JPEG", book, "JPEG digest", image=jpeg + b"\x00")
    rejects("changed raw pixels", book, "RGB digest", pixels=rgb + b"\x00")
    rejects("omitted earlier evidence", book, "prior signed evidence digest", proof=b"")
    rotation = copy.deepcopy(book)
    next(e for e in rotation["records"] if e["claim"]["action"] == "rotate")["signatures"].pop()
    rejects("missing countersignature", rotation, "signature count")
    altered = copy.deepcopy(book)
    slot = altered["records"][-1]["signatures"]
    sig = bytearray(base64.b64decode(slot[0]))
    sig[0] ^= 1
    slot[0] = base64.b64encode(sig).decode()
    rejects("modified signature", altered, "invalid ML-DSA-65")
    return 8


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", required=True, help="independently trusted initial key fingerprint")
    parser.add_argument("--head", required=True, help="independently trusted current record digest")
    parser.add_argument("--self-test", action="store_true", help="also exercise rejection cases")
    args = parser.parse_args()
    require(version("dilithium-py") == "1.5.1", "install dilithium-py==1.5.1")
    book = load(HERE / "fixture.json")
    rgb = (ROUND / "photos" / "channel-islands.rgb").read_bytes()
    jpeg = (ROUND / "photos" / "channel-islands-reference.jpg").read_bytes()
    scope, legacy_evidence = legacy_context(rgb)
    count = verify(book, args.root, args.head, scope, legacy_evidence, rgb, jpeg)
    result = {"records": count, "head": args.head}
    if args.self_test:
        result["negativeControlsPassed"] = negative_controls(book, args.root, args.head, scope, legacy_evidence, rgb, jpeg)
    print(json.dumps(result))


if __name__ == "__main__":
    try:
        main()
    except ValueError as error:
        raise SystemExit(str(error)) from None
