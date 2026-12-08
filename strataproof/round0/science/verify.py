"""Independent Python 3 standard-library check of the published Round 0 receipt."""
import hashlib
import itertools
import json
from pathlib import Path
import sys


def check(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).digest()


def canonical(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()


def run(problem, receipt):
    original = bytes.fromhex(problem["originalRecipeHex"])
    check(digest(original).hex() == problem["originalRecipeSha256"], "Historical source mismatch")
    count = original[2]
    check(count == 8, "This verifier checks the 8-layer profile")
    pos = 3
    layers = []
    for _ in range(count):
        end = pos + 7
        if original[pos] == 3:
            end += original[pos + 6]
        layers.append(original[pos:end])
        pos = end
    check(pos == len(original), "Layer parser did not consume the recipe")
    revised = list(layers)
    touched = set()
    for item in problem["edits"]:
        slot = item["index"]
        check(layers[slot][7:].decode("ascii") == item["before"], "Original lettering mismatch")
        text = item["after"].encode("ascii")
        revised[slot] = layers[slot][:6] + bytes([len(text)]) + text
        touched.add(slot)
    check(receipt["modeledRecipeSha256"] == digest(original[:3] + b"".join(revised)).hex(), "Remix mismatch")

    def leaf(slot, data):
        prefix = b"\0" + bytes.fromhex(problem["definitionSha256"]) + original[:3] + bytes([slot])
        return digest(prefix + len(data).to_bytes(2, "big") + data)

    def children(node):
        if node >= count:
            return {node - count}
        return children(node*2) | children(node*2+1)

    def evaluate(nodes, patches):
        def visit(node):
            if node in nodes:
                return nodes[node]
            if node >= count:
                slot = node-count
                check(slot in patches, "Incomplete proof frontier")
                return leaf(slot, patches[slot])
            return digest(b"\1" + visit(node*2) + visit(node*2+1))
        return visit(1).hex()

    # A third calculation examines every subset of untouched witness nodes for this commission.
    # Each candidate must cover every untouched slot exactly once, and no touched slot.
    untouched = set(range(count)) - touched
    pool = [node for node in range(2, 2*count) if children(node) <= untouched]
    legal = []
    for n in range(len(pool)+1):
        for proposal in itertools.combinations(pool,n):
            covered = [slot for node in proposal for slot in children(node)]
            if len(covered) == len(untouched) and set(covered) == untouched:
                legal.append(proposal)
    best = min(map(len,legal))
    check([v for v in legal if len(v)==best] == [tuple(receipt["frontier"])], "Minimum or uniqueness differs")
    check(receipt["baselineBytes"] == len(untouched)*32 and receipt["bestBytes"] == best*32, "Score mismatch")
    check(receipt["feasibleFrontiers"] == len(legal) and receipt["optimalNodes"] == best, "Census mismatch")
    check(receipt["savedBytes"] == (len(untouched)-best)*32, "Savings mismatch")

    # Authenticate both complete trees and the smaller packet separately.
    for name, records in [("oldRoot",layers),("newRoot",revised)]:
        check(evaluate({},dict(enumerate(records))) == receipt[name], "Full-tree root mismatch")
    witness = {x["node"]:bytes.fromhex(x["digest"]) for x in receipt["proof"]["witness"]}
    check(sorted(witness) == sorted(receipt["frontier"]) and len(witness)==len(receipt["proof"]["witness"]), "Bad frontier")
    for label, wanted, revision in [("before", "oldRoot",layers),("after", "newRoot",revised)]:
        patch = {x["index"]:bytes.fromhex(x[label]) for x in receipt["proof"]["edits"]}
        check(set(patch) == touched and len(patch) == len(receipt["proof"]["edits"]), "Bad patch")
        check(all(patch[i] == revision[i] for i in touched), "Disclosed caption mismatch")
        check(evaluate(witness, patch) == receipt[wanted], "Partial-tree root mismatch")
    core = {k:v for k,v in receipt.items() if k!="receiptSha256"}
    check(digest(canonical(core)).hex() == receipt["receiptSha256"], "Receipt digest mismatch")
    print(f'{len(legal)} frontiers, unique minimum {best} digests ({best*32} bytes); both roots reproduced.')
    print(receipt["receiptSha256"])


if __name__ == "__main__":
    here = Path(__file__).resolve().parent
    source = Path(sys.argv[1]) if len(sys.argv)>1 else here/"round-zero-run.json"
    run(json.loads((here/"round-zero-problem.json").read_text()),json.loads(source.read_text())["result"])
