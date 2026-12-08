#!/usr/bin/env python3
"""Replay the published A-01 match offline and prepare an operator's public report."""
import argparse
import hashlib
import json
import platform
import re
import subprocess
import sys
import tarfile
import tempfile
import zlib
from datetime import datetime, timezone
from pathlib import Path

ARCHIVE = "5b8191a713302c13dbb12f4c4839a8419f4ca036111c752718973fb08c34d132"
FREEZE = "4ef28af928c548de1a02d0a75f4ab793e87deb661c0a152e1443434d5920db38"
CORPUS = "2d5b2c9f49b2aabf80195b9b430186ae1cdeb7d8c06c62087037fa9ca2fbb272"
FORMAT = "strata.a-01.operator-report/1"
ACCOUNT = r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?"
EVIDENCE = ("verified", "freezeSha256", "corpusSha256", "resultSha256", "verifierSha256",
            "decoderSha256", "readerBytes", "assets", "entries", "packetsDecoded", "scores",
            "eligibleIds", "winnerIds", "rejectionControls", "conventionalFileBytes")


def read_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Duplicate JSON field")
        result[key] = value
    return result


def read_json(path):
    if path.stat().st_size > 200_000:
        raise ValueError("Report exceeds the supported size")
    return json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=read_object)


def execute(archive, fresh):
    if archive.stat().st_size != 386855 or hashlib.sha256(archive.read_bytes()).hexdigest() != ARCHIVE:
        raise ValueError("Archive differs from the published A-01 kit")
    with tempfile.TemporaryDirectory() as temp:
        directory = Path(temp)
        with tarfile.open(archive, mode="r:gz") as tar:
            # The pinned official archive contains regular files and directories only.
            if any(not (m.isdir() or m.isfile()) for m in tar.getmembers()):
                raise ValueError("Unsupported archive member")
            tar.extractall(directory, filter="data")
        kit = directory / "first"
        command = [sys.executable, "-B", "independent/verify_match.py", "--kit", ".",
                   "--freeze-sha256", FREEZE, "--corpus-sha256", CORPUS, "--self-test"]
        if fresh:
            subprocess.run([sys.executable, "-B", "run.py", "--corpus", "corpus",
                            "--freeze-pin", FREEZE, "--corpus-pin", CORPUS,
                            "--out", str(directory / "new")], cwd=kit, check=True, timeout=800)
            command.extend(["--fresh-run", str(directory / "new")])
        path = directory / "evidence.json"
        subprocess.run(command + ["--output", str(path)], cwd=kit,
                       check=True, stdout=subprocess.DEVNULL, timeout=120)
        verified = read_json(path)
        evidence = {name: verified[name] for name in EVIDENCE}
        return evidence, verified.get("freshProcessReplay")


def canonical(value):
    return json.dumps(value, allow_nan=False, sort_keys=True, separators=(",", ":"))


def account_name(value):
    if not isinstance(value, str) or not re.fullmatch(ACCOUNT, value):
        raise ValueError("Use your public GitHub account name")
    return value


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    make = actions.add_parser("replay", help="generate a report from a fresh verification")
    make.add_argument("archive", type=Path)
    make.add_argument("--operator", required=True, help="your public GitHub account")
    make.add_argument("--out", required=True, type=Path)
    make.add_argument("--rerun-solvers", action="store_true",
                      help="also rerun both solvers and the baseline, and require byte-identical packets")
    check = actions.add_parser("check", help="verify reported measurements offline")
    check.add_argument("archive", type=Path)
    check.add_argument("report", type=Path)
    args = parser.parse_args()
    if args.action == "replay":
        account = account_name(args.operator)
        if args.out.exists():
            raise ValueError("Choose a new output file")
        measured, rerun = execute(args.archive, args.rerun_solvers)
        report = {
            "schema": FORMAT, "match": "A-01", "kitSha256": ARCHIVE,
            "operatorGitHub": account, "recordedAt": datetime.now(timezone.utc).isoformat(),
            "environment": {"system": platform.system(), "python": platform.python_version(),
                            "zlib": zlib.ZLIB_RUNTIME_VERSION},
            "evidence": measured, "solverRerun": rerun,
        }
        with args.out.open("x", encoding="utf-8") as out:
            out.write(json.dumps(report, indent=2, sort_keys=True) + "\n")
        print(f"Wrote {args.out} after checking {measured['packetsDecoded']} packets")
        return

    candidate = read_json(args.report)
    if (candidate["schema"], candidate["match"], candidate["kitSha256"]) != (FORMAT, "A-01", ARCHIVE):
        raise ValueError("Unexpected report version, match or archive")
    account_name(candidate["operatorGitHub"])
    measured, _ = execute(args.archive, False)
    if canonical(candidate["evidence"]) != canonical(measured):
        raise ValueError("Reported measurements differ from the fresh packet verification")
    rerun = candidate["solverRerun"]
    if rerun is not None:
        if (type(rerun["identicalPackets"]) is not int or rerun["identicalPackets"] != 9
                or rerun["identicalWinnerSet"] is not True
                or not re.fullmatch(r"[0-9a-f]{64}", rerun["resultSha256"])):
            raise ValueError("Invalid solver rerun declaration")
    print("Packet scores and all nine rejection controls agree with this replay.")
    print("Review the submitter's public account, independence and any solver rerun declaration separately.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, tarfile.TarError, subprocess.SubprocessError) as error:
        sys.exit(f"A-01 replay failed: {error}")
