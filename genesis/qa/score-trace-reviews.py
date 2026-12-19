"""Run with Python 3 and five JSON exports, one per reader."""
import argparse
import json
from collections import Counter
from pathlib import Path

TRIALS = [{'kind': 'resident', 'group': 'Vandal', 'candidates': [1, 789, 1577, 2365], 'target': 1}, {'kind': 'resident', 'group': 'Vandal', 'candidates': [453, 1241, 2029, 2817], 'target': 1241}, {'kind': 'resident', 'group': 'Splicer', 'candidates': [2, 790, 1578, 2366], 'target': 2}, {'kind': 'resident', 'group': 'Splicer', 'candidates': [454, 1242, 2030, 2818], 'target': 1242}, {'kind': 'resident', 'group': 'Billposter', 'candidates': [3, 791, 1579, 2367], 'target': 3}, {'kind': 'resident', 'group': 'Billposter', 'candidates': [455, 1243, 2031, 2819], 'target': 1243}, {'kind': 'resident', 'group': 'Captionist', 'candidates': [4, 792, 1580, 2368], 'target': 4}, {'kind': 'resident', 'group': 'Captionist', 'candidates': [456, 1244, 2032, 2820], 'target': 1244}, {'kind': 'trench', 'group': 'Sounding court', 'candidates': [1, 788, 1575, 2362], 'target': 1}, {'kind': 'trench', 'group': 'Sounding court', 'candidates': [452, 1239, 2026, 2816], 'target': 1239}, {'kind': 'trench', 'group': 'Evaluation comb', 'candidates': [2, 792, 1579, 2368], 'target': 2}, {'kind': 'trench', 'group': 'Evaluation comb', 'candidates': [456, 1243, 2032, 2822], 'target': 1243}, {'kind': 'trench', 'group': 'Returned enclosure', 'candidates': [3, 790, 1582, 2369], 'target': 3}, {'kind': 'trench', 'group': 'Returned enclosure', 'candidates': [454, 1246, 2033, 2820], 'target': 1246}, {'kind': 'trench', 'group': 'Folded traverse', 'candidates': [4, 791, 1578, 2365], 'target': 4}, {'kind': 'trench', 'group': 'Folded traverse', 'candidates': [455, 1242, 2029, 2819], 'target': 1242}]

def score(paths):
    expected = {(t["kind"], t["target"]): t for t in TRIALS}
    results = {key: [] for key in expected}
    seen = set()
    for path in paths:
        rows = json.loads(path.read_text(encoding="utf-8-sig"))
        if not isinstance(rows, list) or len(rows) != len(expected):
            raise ValueError(f"{path}: incomplete review")
        identity = []
        used = set()
        for row in rows:
            key = (row["kind"], row["target"])
            trial = expected.get(key)
            if not trial or key in used:
                raise ValueError(f"{path}: unknown or repeated trial")
            pick, cue = row["selected"], row["cue"].strip()
            if (trial["candidates"] != row["candidates"] or sorted(row["order"]) != sorted(trial["candidates"])
                    or pick not in trial["candidates"] or not cue or trial["group"] != row["group"]):
                raise ValueError(f"{path}: invalid answer for {key}")
            used.add(key)
            identity.append((key, tuple(row["order"]), pick, cue))
            results[key].append((pick, cue))
        fingerprint = tuple(sorted(identity))
        if fingerprint in seen:
            raise ValueError(f"{path}: repeated export")
        seen.add(fingerprint)
    for kind in ("resident", "trench"):
        ranked = sorted((sum(pick == target for pick, _ in answers), target, answers)
                        for (k, target), answers in results.items() if k == kind)
        cutoff = ranked[1][0]
        print(f"\n{kind.capitalize()} revision candidates, including ties at second place")
        for hits, target, answers in ranked:
            if hits > cutoff:
                break
            print(f"  #{target:04d}  {hits}/{len(paths)} matched")
            print("    Confused with", dict(Counter(p for p, _ in answers if p != target)))
            for pick, cue in answers:
                print(f"    Chose #{pick:04d}: {cue}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", type=Path, nargs=5)
    try:
        score(parser.parse_args().files)
    except (OSError, KeyError, TypeError, ValueError, AttributeError) as exc:
        parser.exit(2, f"Invalid review: {exc}\n")
