"""Recompute the first studio match with an independent standard-library reader."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import sys

sys.dont_write_bytecode = True
from ssp1_reference import decode


def check(condition, error):
    if not condition:
        raise ValueError(error)


def digest(data):
    return sha256(data).hexdigest()


def fields_no_duplicates(pairs):
    output = {}
    for key, value in pairs:
        check(key not in output, "duplicate JSON field")
        output[key] = value
    return output


def read_json(data):
    return json.loads(data.decode("utf-8"), object_pairs_hook=fields_no_duplicates)


def exact_int(value, label):
    check(type(value) is int and value >= 0, f"invalid {label}")
    return value


def read_artifact(directory, relative, limit=8*1024*1024):
    check(isinstance(relative, str) and relative, "empty artifact path")
    p = (directory / relative).resolve()
    check(not Path(relative).is_absolute() and p.is_relative_to(directory.resolve()), "artifact outside kit")
    check(p.is_file() and p.stat().st_size <= limit, f"invalid artifact: {relative}")
    return p.read_bytes()


def read_packet(packet, width, height, pixels):
    w, h, recovered = decode(packet)
    check((w, h) == (width, height), "packet dimensions differ")
    check(recovered == pixels, "packet pixels differ")
    return len(packet)


IDS = ("reference-grid", "studio-refine", "plane-search")


def ranking(scores):
    baseline = scores["reference-grid"]
    eligible = sorted(k for k, value in scores.items() if k != "reference-grid" and value < baseline)
    if not eligible:
        return [], []
    best = min(scores[k] for k in eligible)
    return eligible, [k for k in eligible if scores[k] == best]


def unique_rows(rows, key="id"):
    check(isinstance(rows, list), "invalid row set")
    mapped = {}
    for row in rows:
        check(isinstance(row, dict) and isinstance(row.get(key), str) and row[key], "invalid row identity")
        check(row[key] not in mapped, "duplicate row identity")
        mapped[row[key]] = row
    return mapped


def listed_ids(actual, expected, name):
    check(isinstance(actual, list) and all(isinstance(v, str) for v in actual), f"invalid {name}")
    check(sorted(actual) == sorted(expected), f"incorrect {name}")


def replay(read, freeze_pin, corpus_pin):
    freeze_bytes = read("freeze.json")
    corpus_bytes = read("corpus/manifest.json")
    check(digest(freeze_bytes) == freeze_pin, "freeze differs from trusted commitment")
    check(digest(corpus_bytes) == corpus_pin, "corpus differs from trusted commitment")
    freeze = read_json(freeze_bytes)
    check(freeze["schema"] == "strata.match-freeze/1" and freeze["matchId"] == "studio-001", "unknown freeze format")
    files = freeze["files"]
    check(isinstance(files, dict) and "rules.json" in files and "entries/reader.mjs" in files,
          "missing committed rules or reader")
    for path, sha in files.items():
        check(digest(read(path)) == sha, f"committed file changed: {path}")
    rules = read_json(read("rules.json"))
    check(rules["id"] == freeze["matchId"] and rules["module"] == "A", "wrong rules for this judge")
    check(set(rules["entrants"]) == set(IDS[1:]), "incompatible entrant rules")
    corpus = unique_rows(read_json(corpus_bytes)["assets"])
    check(len(corpus) == 3, "incomplete photograph corpus")
    pixels = {}
    for asset_id, asset in corpus.items():
        width = exact_int(asset["width"], "width")
        height = exact_int(asset["height"], "height")
        check(0 < width <= 128 and 0 < height <= 128, "invalid reference dimensions")
        data = read("corpus/" + asset["rgb"])
        check(len(data) == width*height*3 and digest(data) == asset["pixelSha256"], "reference RGB mismatch")
        pixels[asset_id] = data

    receipt = read_json(read("result.json"))
    check(receipt["schema"] == "strata.studio-match/1" and receipt["status"] == "completed", "incomplete match")
    check(receipt["matchId"] == freeze["matchId"], "wrong match")
    check(exact_int(receipt["rewardPool"], "pool") == 0 and receipt["adoption"] == "unsigned",
          "unsupported financial or adoption claim")
    check(receipt["freezeSha256"] == freeze_pin and receipt["corpusSha256"] == corpus_pin, "incorrect result commitment")
    reader = receipt["reader"]
    check(reader["path"] == "entries/reader.mjs", "unexpected reader")
    reader_bytes = read(reader["path"])
    check(digest(reader_bytes) == reader["sha256"] and len(reader_bytes) == exact_int(reader["bytes"], "reader byte count"),
          "incorrect reader measurement")

    entries = unique_rows(receipt["entries"])
    check(set(entries) == set(IDS), "incomplete entry set")
    scores = {}
    for worker in IDS:
        row = entries[worker]
        role = "baseline" if worker == "reference-grid" else "entrant"
        check(row["role"] == role, "incorrect entry role")
        outputs = unique_rows(row["assets"])
        check(set(outputs) == set(corpus), "incomplete asset set")
        total = 0
        for asset_id, measured in outputs.items():
            reference = corpus[asset_id]
            relative = f"packets/{worker}/{asset_id}.ssp"
            check(measured["packet"] == relative, "unexpected packet path")
            packet = read(relative)
            check(digest(packet) == measured["packetSha256"], "packet digest mismatch")
            check(measured["pixelSha256"] == reference["pixelSha256"], "incorrect reported pixel digest")
            length = read_packet(packet, reference["width"], reference["height"], pixels[asset_id])
            check(length == exact_int(measured["packetBytes"], "packet byte count"), "incorrect packet size")
            total += length
        check(row["allPixelsExact"] is True, "reported pixel check disagrees")
        check(total == exact_int(row["packetBytes"], "packet total"), "incorrect total packet bytes")
        score = total + len(reader_bytes)
        check(score == exact_int(row["scoreBytes"], "score"), "incorrect total score")
        scores[worker] = score
    check(exact_int(receipt["baselineScoreBytes"], "baseline score") == scores["reference-grid"], "incorrect baseline score")
    eligible, winners = ranking(scores)
    listed_ids(receipt["eligibleIds"], eligible, "eligible participants")
    listed_ids(receipt["winnerIds"], winners, "winner set")
    return {"verified": True, "freezeSha256": freeze_pin, "corpusSha256": corpus_pin,
            "resultSha256": digest(read("result.json")), "readerBytes": len(reader_bytes),
            "entries": len(entries), "assets": len(corpus), "packetsDecoded": len(entries)*len(corpus),
            "scores": scores, "eligibleIds": eligible, "winnerIds": winners}


def verified_comparisons(read, corpus_pin, result):
    """Cross-check native format outputs against a separately prepared curator report."""
    refs = read_json(read("corpus/prior-art/prior-art.json"))
    check(refs["corpusSha256"] == corpus_pin, "wrong comparison corpus")
    totals = {"png": 0, "webp": 0, "jxl": 0}
    by_asset = unique_rows(refs["assets"])
    reported = result["conventional"]
    check(set(by_asset) == set(reported), "missing codec comparison")
    for asset_id, reference in by_asset.items():
        for fmt in totals:
            row = reference["outputs"][fmt]
            official = reported[asset_id][fmt.upper()]
            check(row["file"] == f"{asset_id}.{fmt}", "unexpected comparison file")
            packet = read("corpus/prior-art/" + row["file"])
            check(official["exact"] is True and
                  digest(packet) == row["sha256"] == official["sha256"] and
                  len(packet) == exact_int(row["bytes"], "comparison bytes") == exact_int(official["bytes"], "codec bytes"),
                  "codec comparison mismatch")
            totals[fmt] += len(packet)
    check(totals == refs["totals"], "incorrect codec totals")
    return totals


def self_test(read, pins):
    import struct
    from copy import deepcopy
    controls = []
    receipt = read_json(read("result.json"))

    def reject(name, changed=None, expected=None, freeze=None, corpus=None):
        changed = changed or {}
        def modified(path):
            return changed[path] if path in changed else read(path)
        try:
            replay(modified, freeze or pins[0], corpus or pins[1])
        except ValueError as error:
            if expected and expected not in str(error):
                raise AssertionError(f"{name}: unexpected rejection: {error}") from error
            controls.append(name)
            return
        raise AssertionError(f"negative control was accepted: {name}")

    reject("wrong trusted freeze", freeze="0"*64, expected="trusted commitment")
    reject("wrong trusted corpus", corpus="0"*64, expected="trusted commitment")
    reject("altered frozen reader", {"entries/reader.mjs": read("entries/reader.mjs") + b"x"}, "committed file changed")
    row = receipt["entries"][0]["assets"][0]
    reject("packet bit change", {row["packet"]: read(row["packet"])[:-1]}, "packet digest")
    photo = unique_rows(read_json(read("corpus/manifest.json"))["assets"])[row["id"]]
    ref_path = "corpus/" + photo["rgb"]
    image = read(ref_path)
    altered = bytes([image[0] ^ 1]) + image[1:]
    reject("reference bit change", {ref_path: altered}, "reference RGB")
    # A valid raw SSP1 with internally consistent packet claims must still match the actual reference.
    raw = struct.pack(">4sHHBBBBI", b"SSP1", photo["width"], photo["height"], 0, 0, 0, 0, len(altered)) + altered
    dishonest = deepcopy(receipt)
    dishonest["entries"][0]["assets"][0].update(packetBytes=len(raw), packetSha256=digest(raw))
    reject("valid packet with wrong pixels", {row["packet"]: raw, "result.json": json.dumps(dishonest).encode()}, "packet pixels")
    missing = deepcopy(receipt)
    missing["entries"][0]["assets"].pop()
    reject("missing asset", {"result.json": json.dumps(missing).encode()}, "incomplete asset set")
    false_cost = deepcopy(receipt)
    false_cost["entries"][0]["scoreBytes"] -= 1
    reject("underreported cost", {"result.json": json.dumps(false_cost).encode()}, "incorrect total score")
    false_winner = deepcopy(receipt)
    false_winner["winnerIds"] = ["reference-grid"]
    reject("misattributed victory", {"result.json": json.dumps(false_winner).encode()}, "winner set")
    check(ranking(dict(zip(IDS,(10,9,9)))) == (["plane-search","studio-refine"],["plane-search","studio-refine"]), "tie scoring")
    check(ranking(dict(zip(IDS,(10,10,11)))) == ([], []), "strict scoring")
    return controls


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--kit", type=Path, required=True)
    parser.add_argument("--freeze-sha256", required=True, help="Expected SHA-256 of exact freeze.json bytes")
    parser.add_argument("--corpus-sha256", required=True, help="Expected SHA-256 of exact corpus/manifest.json bytes")
    parser.add_argument("--fresh-run", type=Path, help="Compare all packet bytes with a second execution directory")
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    read = lambda name: read_artifact(args.kit, name)
    pins = args.freeze_sha256, args.corpus_sha256
    report = replay(read, *pins)
    report["conventionalFileBytes"] = verified_comparisons(read, pins[1], read_json(read("result.json")))
    if args.fresh_run:
        def read_again(path):
            if path == "result.json" or path.startswith("packets/"):
                return read_artifact(args.fresh_run, path)
            return read(path)
        fresh = replay(read_again, *pins)
        verified_comparisons(read_again, pins[1], read_json(read_again("result.json")))
        paths = [row["packet"] for lane in read_json(read("result.json"))["entries"] for row in lane["assets"]]
        check(all(read(path) == read_again(path) for path in paths), "different packet in fresh execution")
        report["freshProcessReplay"] = {"resultSha256": fresh["resultSha256"], "identicalPackets": len(paths),
                                        "identicalWinnerSet": fresh["winnerIds"] == report["winnerIds"]}
    if args.self_test:
        report["rejectionControls"] = self_test(read, pins)
    report["implementation"] = "independent Python standard-library scorer and SSP1 reader"
    report["operatorScope"] = "Separate process on the same studio host; external operator replay remains open."
    report["verifierSha256"] = digest(Path(__file__).read_bytes())
    report["decoderSha256"] = digest(Path(__file__).with_name("ssp1_reference.py").read_bytes())
    data = json.dumps(report, indent=2, sort_keys=True)+"\n"
    if args.output:
        args.output.write_text(data)
    print(data, end="")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError) as error:
        raise SystemExit(f"Verification rejected: {error}") from None
