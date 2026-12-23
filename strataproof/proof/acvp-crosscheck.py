"""Optional independent verification of the 15 ACVP cases using dilithium-py.

Tested against https://github.com/GiacomoPope/dilithium-py/commit/9a462683e14f00bfde14e7c885569b52253cabc8
(version 1.5.1). With that package installed: python acvp-crosscheck.py
This pure-Python reference implementation is for public fixture verification.
"""
import hashlib
import json
from pathlib import Path

from dilithium_py.ml_dsa import ML_DSA_65

fixture = Path(__file__).with_name("acvp-vectors.json")
if not fixture.exists():
    fixture = Path(__file__).parent.parent / "engine" / "fixtures" / fixture.name
data = fixture.read_bytes()
if hashlib.sha256(data).hexdigest() != "264b2a409c3ccbc32655c4cf6057ff3068eb13f499b0226a3de056b5812adac3":
    raise ValueError("Unexpected ACVP fixture")
cases = json.loads(data)
if [case["tcId"] for case in cases] != list(range(31, 46)):
    raise ValueError("The full NIST ML-DSA-65 pure external group is required")
accepted = 0
for case in cases:
    valid = ML_DSA_65.verify(
        bytes.fromhex(case["pk"]),
        bytes.fromhex(case["message"]),
        bytes.fromhex(case["signature"]),
        ctx=bytes.fromhex(case["context"]),
    )
    if valid is not case["expected"]:
        raise ValueError(f"Wrong result for NIST tcId {case['tcId']}")
    accepted += valid

if accepted != 3:
    raise ValueError("Expected three valid signatures")
print("Pure Python ML-DSA-65 agrees with NIST for tcIds 31–45: 3 valid, 12 invalid.")
