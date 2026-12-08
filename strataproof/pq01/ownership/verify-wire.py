"""Independent PQ-02 cross-check of the fixed OpenSSL-signed research fixture."""
import base64
import hashlib
import json
from pathlib import Path

from dilithium_py.ml_dsa import ML_DSA_65


def sha(payload):
    return hashlib.sha256(payload).digest()


def address(text):
    assert text.startswith("0x") and len(text) == 42
    return bytes.fromhex(text[2:])


def uint256(text):
    return int(text).to_bytes(32, "big")


def key_id(raw):
    assert len(raw) == 1952
    return sha(b"strata.pq02.key.ml-dsa-65.v1\0" + raw)


path = Path(__file__).with_name("transfer-vector.json")
vector = json.loads(path.read_bytes())
scope = vector["scope"]
r = vector["request"]
keys = {role: base64.b64decode(b64, validate=True) for role, b64 in vector["keys"].items()}
policy = uint256(scope["chainId"]) + address(scope["collection"]) + uint256(scope["activationBlock"])
old = key_id(keys["old"])
new = key_id(keys["next"])
delivery = b"".join((uint256(r["id"]), address(r["from"]), address(r["to"]), uint256(r["nonce"]),
                    uint256(r["deadline"]), old, new, sha(bytes.fromhex(r["data"]))))
actions = {
    "recipient": (1, "next", address(r["to"]) + new),
    "arm": (2, "old", uint256(r["id"]) + address(r["from"]) + uint256(0) + old),
    "move": (3, "old", delivery),
    "accept": (4, "next", delivery),
}
expected = set(actions)
for record in vector["records"]:
    action = record["action"]
    expected.remove(action)
    tag, role, body = actions[action]
    payload = b"strata.pq02.ownership.v1\0" + bytes([tag]) + policy + body
    signature = base64.b64decode(record["signature"], validate=True)
    if sha(payload).hex() != record["sha256"]:
        raise ValueError(f"{action}: canonical message digest differs")
    if not ML_DSA_65.verify(keys[role], payload, signature):
        raise ValueError(f"{action}: OpenSSL signature failed independent verification")
    if ML_DSA_65.verify(keys[role], payload + b"!", signature):
        raise ValueError(f"{action}: altered message incorrectly accepted")
if expected:
    raise ValueError("missing actions")
print(json.dumps({"fixtureSha256": sha(path.read_bytes()).hex(), "wireDigestsMatched": 4,
                  "signaturesAccepted": 4, "changedMessagesRejected": 4}))
