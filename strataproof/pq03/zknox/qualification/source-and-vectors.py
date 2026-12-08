"""Compare the actual Git blobs, official NIST inputs/answers, and Python verifier."""
import argparse
import base64
import hashlib
from importlib.metadata import version
import json
from pathlib import Path
import subprocess
import sys
from urllib.request import urlopen

from dilithium_py.ml_dsa import ML_DSA_65

if not __debug__:
    raise SystemExit("Run Python without -O to enable checks")
parser = argparse.ArgumentParser()
parser.add_argument("upstream", type=Path, help="Pinned ETHDILITHIUM checkout with its InterfaceVerifier and sstore2 submodules")
parser.add_argument("--nist-blobs", type=Path, help="Optional directory of raw NIST Git blobs named by their blob ID")
parser.add_argument("--opening", action="store_true", help="Read an additional public PQ-01 witness from the chain checker on stdin")
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent
vendor = root / "vendor"
pin = "4c370bb5ff90d98e1ce8fb96f867126f0fbb9046"
assert version("dilithium-py") == "1.5.1"


def git(repo, *argv):
    return subprocess.check_output(["git", "-C", repo, *argv])


def sha(data):
    return hashlib.sha256(data).hexdigest()


def git_blob_id(data):
    return hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()


def blob(repo, commit, path):
    content = git(repo, "show", f"{commit}:{path}")
    assert git_blob_id(content) == git(repo, "rev-parse", f"{commit}:{path}").decode().strip()
    return content


def nist_blob(oid):
    url = f"https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/{oid}"
    if args.nist_blobs:
        data = (args.nist_blobs / oid).read_bytes()
    else:
        with urlopen(url, timeout=45) as response:
            data = base64.b64decode(json.load(response)["content"])
    assert git_blob_id(data) == oid
    doc = json.loads(data)
    assert (doc["vsId"], doc["algorithm"], doc["mode"], doc["revision"]) == (42, "ML-DSA", "sigVer", "FIPS204")
    return next(group for group in doc["testGroups"] if group["tgId"] == 3)


def check(pk, message, signature, context, verdict):
    def raw(data):
        return bytes.fromhex(data.removeprefix("0x"))
    assert ML_DSA_65.verify(raw(pk), raw(message), raw(signature), ctx=raw(context)) is verdict


entries = []
for file in sorted((vendor / "src").glob("*.sol")):
    path = file.relative_to(vendor).as_posix()
    entries.append((path, "", pin, path))
entries += [("f1600_170.hex", "", pin, "test/f1600_170.hex")]
for package, dep_pin, files in [
    ("InterfaceVerifier", "5ec0596c7fad2fcdde8bdb2dd50565858c84007c", [("InterfaceVerifier/IVerifier.sol", "src/IVerifier.sol")]),
    ("sstore2", "0a28fe61b6e81de9a05b462a24b9f4ba8c70d5b7", [("sstore2/SSTORE2.sol", "contracts/SSTORE2.sol"), ("sstore2/utils/Bytecode.sol", "contracts/utils/Bytecode.sol")]),
]:
    dep = f"lib/{package}"
    assert git(args.upstream, "rev-parse", f"{pin}:{dep}").decode().strip() == dep_pin
    entries += [(v, dep, dep_pin, u) for v, u in files]

same = []
for local, subdir, commit, path in entries:
    original = blob(args.upstream / subdir, commit, path)
    assert (vendor / local).read_bytes() == original, local
    same.append(dict(vendored=local, path=path, gitlink=subdir or None, commit=commit, blob=git_blob_id(original), sha256=sha(original)))
assert len(same) == 10
alternative = blob(args.upstream, pin, "src/ZKNOX_ethdilithium.sol")
assert b"sampleInBallKeccakPrng" in alternative and b"initPrng(abi.encodePacked(pk.tr, mPrime))" in alternative
assert not (vendor / "src/ZKNOX_ethdilithium.sol").exists()
corpus = (root.parent / "corpus" / "vectors.json").read_bytes()
assert sha(corpus) == "d907198299623c174a578f2da4808f36d4c5471374226e14135434514bb77bb5"
cases = json.loads(corpus)["cases"]
assert len(cases) == 21
nist_input = "1422a45a43c956461c7a7284ac0d97407c757846"
nist_answer = "9feb76ef191f386e4dc9b255219e5db2cf389159"
inputs, answers = nist_blob(nist_input), nist_blob(nist_answer)
assert (inputs["parameterSet"], inputs["signatureInterface"], inputs["preHash"]) == ("ML-DSA-65", "external", "pure")
expected = {t["tcId"]: t["testPassed"] for t in answers["tests"]}
assert sorted(expected) == list(range(31, 46))
assert [t["tcId"] for t in inputs["tests"]] == list(range(31, 46))
for official, published in zip(inputs["tests"], cases[:15], strict=True):
    assert published["id"] == f"nist-{official['tcId']}"
    for field in ["pk", "message", "context", "signature"]:
        assert bytes.fromhex(published[field]) == bytes.fromhex(official[field])
    assert published["expected"] is expected[official["tcId"]]
for row in cases:
    check(row["pk"], row["message"], row["signature"], row["context"], row["expected"])

kat = blob(args.upstream, pin, "test/KAT/mldsa65_vectors.json")
kat_cases = json.loads(kat)
assert len(kat_cases["vectors"]) == 28
for row in kat_cases["vectors"]:
    check(row["pk"], row["msg"], row["sig"], row["ctx"], row["valid"])
digest = kat_cases["hash32"]
pk = next(v["pk"] for v in kat_cases["vectors"] if v["name"] == digest["key"])
check(pk, digest["hash"], digest["sig"], "", True)
report = dict(upstreamCommit=pin, byteIdenticalInputs=same, alternateEthdilithiumSha256=sha(alternative),
              nistInputGitBlob=nist_input, nistAnswerGitBlob=nist_answer, publicCorpusSha256=sha(corpus),
              pythonImplementation="dilithium-py " + version("dilithium-py"),
              nistResults=dict(accepted=[i for i in expected if expected[i]], rejected=sum(not v for v in expected.values())),
              captionistAccepted=sum(row["expected"] for row in cases[15:]),
              upstreamVectorSha256=sha(kat), upstreamVectorsMatched=28, upstreamAdditionalDigestMatched=True)
if args.opening:
    witness = json.load(sys.stdin)
    assert witness["tx"] == "0x5524f0bd02933ac4b36a2c04e6a94602c384a1b168739c5dc0d813cfba465f7a"
    assert witness["digest"] == "0xb8135ffe356cdf96f298bb271eb1f2afdb85181d43886e41331640df4d0cea6b"
    check(witness["pk"], witness["digest"], witness["signature"], "", True)
    check(witness["pk"], witness["digest"], witness["signature"], "01", False)
    report["minedPq01Opening"] = {"tx":witness["tx"], "digest":witness["digest"], "emptyContextVerified":True, "changedContextRejected":True}
print(json.dumps(report, indent=2))
