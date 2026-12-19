"""Strata problem PQ-01 "One signature, many actions" -- reference kit.

Task: authorize a ledger of press actions (delegate / issue) with ML-DSA-65 so
that an independent checker accepts every action exactly once, under the right
controller's key, and rejects every tampered variant. Score = number of ML-DSA
verifications (dominant on-chain cost) then total evidence bytes.

  python3 -I match.py gen  <seed> <out_actions.json>
  python3 -I match.py solve <per-action|merkle> <actions.json> <out_entry.json>
  python3 -I match.py check <actions.json> <entry.json>

Keys here are fresh research keys. They hold no rights over any real edition.
"""
import hashlib, json, random, sys
from dilithium_py.ml_dsa import ML_DSA_65

DOMAIN = b"strata.pq-01.research.v0"
SIG_BYTES, PK_BYTES = 3309, 1952

def h(*parts): return hashlib.sha3_256(b"".join(parts)).digest()
def leaf(a): return h(b"\x00leaf", DOMAIN, json.dumps(a, sort_keys=True, separators=(",", ":")).encode())
def node(l, r): return h(b"\x01node", l, r)

def tree(leaves):
    levels = [leaves]
    while len(levels[-1]) > 1:
        cur = levels[-1]; nxt = []
        for i in range(0, len(cur), 2):
            nxt.append(node(cur[i], cur[i + 1] if i + 1 < len(cur) else cur[i]))
        levels.append(nxt)
    return levels

def path(levels, i):
    out = []
    for lv in levels[:-1]:
        sib = i ^ 1
        out.append((lv[sib] if sib < len(lv) else lv[i]).hex()); i //= 2
    return out

def root_from(lf, i, p):
    x = lf
    for s in p:
        s = bytes.fromhex(s); x = node(x, s) if i % 2 == 0 else node(s, x); i //= 2
    return x

# ---------------------------------------------------------------- generator
def gen(seed):
    rnd = random.Random(seed)
    ctrls = ["host", "studio", "guest"]
    seq = {c: 0 for c in ctrls}; actions = []
    keys = {}
    for c in ctrls:  # deterministic research keys from the seed
        ML_DSA_65.set_drbg_seed(hashlib.sha3_384(f"{seed}:{c}".encode()).digest()[:48]) if hasattr(ML_DSA_65, "set_drbg_seed") else None
        pk, sk = ML_DSA_65.keygen(); keys[c] = (pk.hex(), sk.hex())
    for n in range(rnd.randint(48, 80)):
        c = rnd.choices(ctrls, [5, 3, 2])[0]
        kind = "delegate" if rnd.random() < 0.2 and c != "guest" else "issue"
        a = {"n": n, "controller": c, "seq": seq[c], "kind": kind,
             "output": hashlib.sha3_256(f"{seed}:{n}".encode()).hexdigest()[:16]}
        if kind == "delegate": a["to"] = "studio" if c == "host" else "guest"; a["qty"] = rnd.randint(1, 3)
        seq[c] += 1; actions.append(a)
    return {"seed": seed, "domain": DOMAIN.decode(), "actions": actions,
            "publicKeys": {c: keys[c][0] for c in ctrls},
            "_secretKeys_research_only": {c: keys[c][1] for c in ctrls}}

# ---------------------------------------------------------------- solvers
def solve(strategy, spec):
    sk = {c: bytes.fromhex(v) for c, v in spec["_secretKeys_research_only"].items()}
    acts = spec["actions"]; batches = []
    if strategy == "per-action":
        for a in acts:
            m = leaf(a)
            batches.append({"signer": a["controller"], "items": [{"n": a["n"], "path": []}],
                            "root": m.hex(), "sig": ML_DSA_65.sign(sk[a["controller"]], m).hex()})
    elif strategy == "merkle":  # one signature per controller over a tree of its actions
        for c in sk:
            mine = [a for a in acts if a["controller"] == c]
            if not mine: continue
            lv = tree([leaf(a) for a in mine]); r = lv[-1][0]
            batches.append({"signer": c, "root": r.hex(), "sig": ML_DSA_65.sign(sk[c], r).hex(),
                            "items": [{"n": a["n"], "index": i, "path": path(lv, i)} for i, a in enumerate(mine)]})
    else: raise SystemExit("unknown strategy")
    return {"problem": "PQ-01", "strategy": strategy, "batches": batches}

# ---------------------------------------------------------------- checker
def verify_entry(spec, entry):
    acts = {a["n"]: a for a in spec["actions"]}
    pks = {c: bytes.fromhex(v) for c, v in spec["publicKeys"].items()}
    seen = set(); verifs = 0; ev = 0
    for b in entry["batches"]:
        root = bytes.fromhex(b["root"]); sig = bytes.fromhex(b["sig"])
        if len(sig) != SIG_BYTES or not ML_DSA_65.verify(pks[b["signer"]], root, sig): return None, "bad signature"
        verifs += 1; ev += SIG_BYTES + 32 + 1
        for it in b["items"]:
            a = acts.get(it["n"])
            if a is None or it["n"] in seen: return None, "unknown or duplicate action"
            if a["controller"] != b["signer"]: return None, "wrong controller"
            r = leaf(a) if not it["path"] else root_from(leaf(a), it["index"], it["path"])
            if r != root: return None, "action not under signed root"
            seen.add(it["n"]); ev += 32 * len(it["path"]) + 2
    if seen != set(acts): return None, "missing actions"
    return {"mldsaVerifications": verifs, "evidenceBytes": ev}, "ok"

def check(spec, entry):
    score, why = verify_entry(spec, entry)
    if score is None: return {"verdict": "reject", "reason": why}
    # mandatory rejection cases: each tampered variant must fail
    tamper = []
    s2 = json.loads(json.dumps(spec)); s2["actions"][0]["output"] = "0" * 16; tamper.append(("altered output", s2, entry))
    s3 = json.loads(json.dumps(spec)); s3["actions"][-1]["to" if "to" in s3["actions"][-1] else "seq"] = 99; tamper.append(("altered last action", s3, entry))
    e4 = json.loads(json.dumps(entry)); e4["batches"][0]["signer"] = [c for c in spec["publicKeys"] if c != e4["batches"][0]["signer"]][0]; tamper.append(("wrong signer", spec, e4))
    e5 = json.loads(json.dumps(entry)); e5["batches"][-1]["items"].pop(); tamper.append(("dropped action", spec, e5))
    for name, s, e in tamper:
        r, _ = verify_entry(s, e)
        if r is not None: return {"verdict": "reject", "reason": f"accepted tampered case: {name}"}
    return {"verdict": "accept", **score, "actions": len(spec["actions"]), "tamperCasesRejected": len(tamper)}

if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "gen":
        json.dump(gen(int(sys.argv[2])), open(sys.argv[3], "w"))
    elif cmd == "solve":
        json.dump(solve(sys.argv[2], json.load(open(sys.argv[3]))), open(sys.argv[4], "w"))
    elif cmd == "check":
        print(json.dumps(check(json.load(open(sys.argv[2])), json.load(open(sys.argv[3])))))
