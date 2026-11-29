"""Run Cut Room commissions from the private field owner's active roster."""
from concurrent.futures import ThreadPoolExecutor, wait, FIRST_COMPLETED

import shutil
import argparse
import fcntl
import json
import os
import subprocess
import sys
import time
import urllib.error
from pathlib import Path

import hang
import broadcast

HERE = Path(__file__).resolve().parent
# Headlines are paired with the game's eight field briefs in their original order.
HEADLINES = (
    ("STILL", "HERE.", "SAVE ME", "A SEAT."),
    ("RUMOR", "TO LET.", "ONE BED.", "NO SOURCE."),
    ("LAST MEAL", "TO GO.", "REHEAT", "HISTORY."),
    ("STRIKE", "THAT.", "ERRATA", "ENCLOSED."),
    ("SORRY", "ON AIR.", "DEAD AIR", "REPLIES."),
    ("HOLD", "THIS SEAT.", "TABLE", "FOR ONE."),
    ("PASS", "IT ON.", "NOTICE", "REISSUED."),
    ("MEND", "THE MARK.", "RETURN", "TO SENDER."),
)


def commission(state):
    seats = [dict(slot=slot["id"], editionId=slot.get("editionId"), carry=slot.get("carry"), **slot["cutRoom"])
             for slot in state["roster"] if slot["active"] and slot.get("cutRoom")]
    if not seats or state["paused"]:
        return None
    if len(seats) == 1:
        other = "captionist" if seats[0]["character"] == "vandal" else "vandal"
        seats.append(dict(slot=None, character=other, fit=None, name="House printer"))
    number = state["round"]
    a, b, c, d = HEADLINES[(number - 1) % len(HEADLINES)]
    recipe = {}
    for seat in seats:
        key = seat["character"]
        # Everyone can draw from either phrase. The copy cannot identify a voter.
        headline = (a, b) if (number + (seat.get("editionId") or 0)) % 3 else (c, d)
        if seat["slot"] is None:
            headline = ("PROOF", "COPY")
        recipe[key] = list(headline)
    return dict(catalogueVersion=2, fieldRound=number, prompt=state["prompt"], seats=seats, recipe=recipe, inherited=state.get("inherited"))


def recent_choices(root, seats):
    history = {}
    # Only learn from prints that completed the original game's archive flow.
    records = sorted((p for p in root.iterdir() if p.name.isdecimal() and (p / "hung.json").is_file()),
                     key=lambda p: int(p.name), reverse=True)
    for seat in seats:
        role = seat["character"]
        for folder in records:
            path = folder / (role + "-choices.json")
            if path.is_file():
                previous = json.loads((folder / "commission.json").read_text()) if (folder / "commission.json").is_file() else {}
                if not any(s.get("character") == role and s.get("editionId") == seat.get("editionId") for s in previous.get("seats", [])):
                    continue
                history.setdefault(role, []).append(json.loads(path.read_text()))
                if len(history[role]) == 2:
                    break
    return history


def carry_fragments(plan):
    # Only carry a native kit layer that can actually be submitted again.
    for seat in plan["seats"]:
        choice = seat.get("carry")
        if choice:
            try:
                work = hang.jsonreq("/api/wall/" + str(int(choice["work"])))["work"]
            except urllib.error.HTTPError as error:
                if error.code != 404:
                    raise
                continue
            entry = next((e for e in work["entries"] if e["id"] == choice["entry"]), None)
            if entry and any(n.get("kind") == "asset" and n.get("asset") == choice["asset"] for n in entry.get("layers", [])):
                seat["parent"] = dict(work=work["id"], entry=entry["id"], receipt=work["commitment"],
                                      assetUrl="/assets/memes/" + choice["asset"])
            continue
        for prior in plan["history"].get(seat["character"], []):
            parent = prior.get("parent")
            if parent:
                seat["parent"] = parent
                break


def play_commission(folder, plan):
    (folder / "recipe.json").write_text(json.dumps(plan["recipe"]))
    subprocess.run(["node", HERE / "compose.cjs", folder, folder / "recipe.json"], check=True)
    subprocess.run([sys.executable, HERE / "play.py", folder], check=True)
    subprocess.run([sys.executable, HERE / "hang.py", folder], check=True)


def retry_hung_broadcasts(root):
    # Only the completed wall entries get retried here. An active room has its own sender.
    for hung in root.glob("*/hung.json"):
        if broadcast.has_pending(hung.parent):
            broadcast.deliver(hung.parent)


def run(root, count):
    root.mkdir(parents=True, exist_ok=True)
    with (root / ".runner.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        # A settled native result can be re-imported safely after a shutdown.
        for folder in sorted(root.iterdir()):
            if not folder.is_dir() or not folder.name.isdecimal() or (folder / "interrupted.json").exists():
                continue
            if (folder / "hung.json").exists():
                if broadcast.has_pending(folder):
                    broadcast.deliver(folder)
                continue
            if not (folder / "live-bundle.json").exists():
                subprocess.run([sys.executable, HERE / "play.py", folder, "--recover"], check=True)
            if (folder / "live-bundle.json").exists():
                subprocess.run([sys.executable, HERE / "hang.py", folder], check=True)
        interval = int(os.getenv("TRENCHES_INTERVAL", "900" if hang.local else "0"))
        if interval < 0:
            raise ValueError("TRENCHES_INTERVAL must be nonnegative")
        latest = max((p.stat().st_mtime for p in root.glob("*/commission.json")), default=0)
        stop_at = float(os.environ.get("TRENCHES_STOP_AT", "inf"))
        launched = 0
        with ThreadPoolExecutor(max_workers=3) as pool, ThreadPoolExecutor(max_workers=1) as retries:
            pending = set()
            retry_job = None
            retry_at = time.monotonic() + 60
            while (count is None or launched < count) and time.time() < stop_at:
                if time.monotonic() >= retry_at and (not retry_job or retry_job.done()):
                    retry_job = retries.submit(retry_hung_broadcasts, root)
                    retry_at = time.monotonic() + 60
                for job in tuple(pending):
                    if job.done():
                        job.result()
                        pending.remove(job)
                if len(pending) == 3:
                    wait(pending, return_when=FIRST_COMPLETED)
                    continue
                if time.time() < latest + interval or shutil.disk_usage(root).free < 512 * 1024**2:
                    time.sleep(5)
                    continue
                try:
                    state = hang.jsonreq("/api/state")
                except urllib.error.HTTPError as error:
                    if error.code != 503:
                        raise
                    time.sleep(3)
                    continue
                plan = commission(state)
                folder = root / str(state["round"])
                if plan and not folder.exists():
                    plan['history'] = recent_choices(root, plan['seats'])
                    carry_fragments(plan)
                    folder.mkdir()
                    (folder / "commission.json").write_text(json.dumps(plan))
                    print("Commission", state["round"], [s["name"] for s in plan["seats"]], flush=True)
                    pending.add(pool.submit(play_commission, folder, plan))
                    latest = time.time()
                    launched += 1
                if count is None or launched < count:
                    # Selection is locked until the field boundary. An empty field can wake at any time.
                    remaining = (state["closesAt"] - state["now"]) / 1000 if state["closesAt"] else 8
                    time.sleep(max(0.5, min(remaining, 30)))
            for job in pending:
                job.result()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--rounds", type=int, help="stop after this many new commissions")
    args = parser.parse_args()
    if args.rounds is not None and args.rounds < 1:
        parser.error("--rounds must be positive")
    if not hang.local and not (os.getenv("CUT_ROOM_TOKEN") and os.getenv("TRENCHES_TOKEN")):
        parser.error("set both private service tokens before starting the runner")
    run(args.directory.resolve(), args.rounds)
