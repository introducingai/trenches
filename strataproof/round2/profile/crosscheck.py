"""Independently check the two signed revisions per reference NFT (dilithium-py 1.5.1)."""
import base64
import hashlib
import importlib.util
import json
from pathlib import Path

from dilithium_py.ml_dsa import ML_DSA_65

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
TAG = b"strata.still.representation-issuer.v1"
ZERO = "00" * 32
DIGEST = lambda value: hashlib.sha256(value).digest()
SPKI_PREFIX = bytes.fromhex("308207b2300b0609608648016503040312038207a100")


def word(n):
    return int(n).to_bytes(32, "big")


def message(claim):
    c = claim
    return DIGEST(b"".join((
        DIGEST(TAG), word(c["chainId"]), word(int(c["collection"][2:], 16)),
        word(c["tokenId"]), word(c["revision"]), bytes.fromhex(c["parent"]), word(c["width"]),
        word(c["height"]), bytes.fromhex(c["pixelSha256"]), bytes.fromhex(c["packetSha256"]),
        word(c["packetBytes"]), bytes.fromhex(c["readerSha256"]), word(c["readerBytes"]),
        bytes.fromhex(c["keyId"]),
    )))


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def main():
    book = json.loads((HERE / "revisions.json").read_text())
    policy = json.loads((HERE / "policy.json").read_text())
    corpus = json.loads((ROOT / "photos/manifest.json").read_text())
    der = base64.b64decode(book["authority"]["publicKeySpkiBase64"], validate=True)
    raw = der[len(SPKI_PREFIX):]
    reader = (ROOT / "codec/reader.mjs").read_bytes()
    check(len(raw) == 1952 and der.startswith(SPKI_PREFIX), "Incorrect SPKI")
    check(DIGEST(raw).hex() == policy["keyId"] == book["authority"]["keyId"], "Authority mismatch")
    check(book["schema"] == policy["schema"] == TAG.decode() and book["role"] == "representation-issuer-fixture", "Profile mismatch")
    source = importlib.util.spec_from_file_location("independent_ssp", ROOT / "codec/verify-independent.py")
    ssp = importlib.util.module_from_spec(source)
    source.loader.exec_module(ssp)
    verified = 0
    for i, (asset, clip) in enumerate(zip(book["assets"], corpus["clips"], strict=True)):
        check(asset["tokenId"] == str(2001+i) and asset["id"] == clip["id"], "Token mismatch")
        oracle = (ROOT / "photos" / clip["rgb"]).read_bytes()
        identity = (clip["width"], clip["height"], DIGEST(oracle).hex())
        check(identity[2] == clip["sha256"] == asset["pixelSha256"], "Pixel identity mismatch")
        parent = ZERO
        prior_cost = None
        check(len(asset["revisions"]) >= 2, "Missing improvement")
        for irev, entry in enumerate(asset["revisions"]):
            c = entry["claim"]
            check((c["chainId"], c["collection"], c["tokenId"], c["keyId"]) ==
                  (policy["chainId"], policy["collection"], asset["tokenId"], policy["keyId"]), "Wrong domain")
            check(c["revision"] == irev and c["parent"] == parent, "Broken parent link")
            check((c["width"], c["height"], c["pixelSha256"]) == identity, "Wrong statement")
            body = message(c)
            sig = base64.b64decode(entry["signatureBase64"], validate=True)
            check(body.hex() == entry["claimSha256"] and ML_DSA_65.verify(raw, body, sig), "Invalid signature")
            packet_path = (ROOT / "codec" / entry["packetPath"]).resolve()
            check(packet_path.parent == (ROOT / "codec/packets").resolve(), "Unexpected packet path")
            packet = packet_path.read_bytes()
            check(c["readerSha256"] == DIGEST(reader).hex() and c["readerBytes"] == len(reader), "Wrong reader")
            check(c["packetSha256"] == DIGEST(packet).hex() and c["packetBytes"] == len(packet), "Wrong packet")
            w, h, recovered = ssp.decode(packet)
            check((w, h) == identity[:2] and recovered == oracle, "Wrong recovered pixels")
            cost = len(reader) + len(packet)
            check(prior_cost is None or cost < prior_cost, "No measured improvement")
            check(not ML_DSA_65.verify(raw, body, sig, ctx=b"another-domain"), "Wrong context accepted")
            parent, prior_cost = body.hex(), cost
            verified += 1
    print(f"Independent Python replay verified {verified} ML-DSA-65 authorizations, parent links, exact pixels and byte costs.")


if __name__ == "__main__":
    main()
