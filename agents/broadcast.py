"""Publish accepted native game snapshots in order, outside the native room clock."""
import base64
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
import json
import os
import secrets
import sys
import urllib.error

import hang

PHASES = ("opening", "revision", "vote", "reveal")
ROUTE = "/api/wall/commission?broadcast=1"


def read(path):
    return json.loads(path.read_text())


def save(path, value):
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")))
    temporary.replace(path)


def milliseconds(instant):
    if not instant:
        return None
    return round(datetime.fromisoformat(instant.replace("Z", "+00:00")).timestamp() * 1000)


def has_pending(folder):
    if (folder / "broadcast-reveal.sent").exists() or not (folder / "broadcast-opening.json").exists():
        return False
    return any((folder / f"broadcast-{p}.json").exists() and
               not (folder / f"broadcast-{p}.sent").exists() for p in PHASES)


def deliver(folder):
    key = os.environ.get("TRENCHES_COMMISSION_KEY")
    if not key:
        return
    for phase in PHASES:
        path = folder / f"broadcast-{phase}.json"
        ack = path.with_suffix(".sent")
        if ack.exists():
            continue
        if not path.is_file():
            break
        try:
            packet = read(path)
            for paper in packet.get("papers", []):
                image = paper.pop("localImage", None)
                if image:
                    raw = (folder / image).read_bytes()
                    paper["image"] = "data:image/png;base64," + base64.b64encode(raw).decode("ascii")
            hang.req(ROUTE, packet, key, timeout=10)
            ack.touch()
        except (OSError, ValueError) as error:
            # Never log HTTP bodies or headers: the game evidence stays private on disk.
            code = f" (HTTP {error.code})" if isinstance(error, urllib.error.HTTPError) else ""
            print(f"Broadcast {phase} pending{code}; retained for retry.", file=sys.stderr, flush=True)
            return


class Broadcast:
    def __init__(self, folder, battle, seats, people):
        self.folder = folder
        self.identity = {"battle": battle["id"], "round": battle["roundId"]}
        self.send = ThreadPoolExecutor(max_workers=1)
        labels = list("ABCD"[:len(seats)])
        secrets.SystemRandom().shuffle(labels)
        self.seats = sorted(zip(labels, seats, people), key=lambda item: item[0])
        save(folder / "broadcast-seats.json",
             [{"paper": name, "role": seat["character"], "creator": person["id"]}
              for name, seat, person in self.seats])

    def enqueue(self, phase, **fields):
        save(self.folder / f"broadcast-{phase}.json", {**self.identity, "phase": phase, **fields})
        self.send.submit(deliver, self.folder)

    def snapshots(self, seats, entries, opening):
        by_role = {seat["character"]: entry for seat, entry in zip(seats, entries)}
        suffix = "-draft.png" if opening else ".png"
        return [{"paper": name, "scene": by_role[seat["character"]]["scene"],
                 "localImage": seat["character"] + suffix,
                 **({"creator": person["id"]} if opening else {})}
                for name, seat, person in self.seats]

    def opening(self, native, seats, entries, brief):
        self.enqueue("opening", brief=brief, startsAt=milliseconds(native["startsAt"]),
                     halfwayAt=milliseconds(native["mutationRevealsAt"]), endsAt=milliseconds(native["endsAt"]),
                     voteEndsAt=milliseconds(native.get("votingEndsAt")),
                     papers=self.snapshots(seats, entries, opening=True))

    def revision(self, rule, seats, entries):
        self.enqueue("revision", rule=rule, papers=self.snapshots(seats, entries, opening=False))

    def vote(self, native):
        self.enqueue("vote", voteEndsAt=milliseconds(native.get("votingEndsAt")))


def reveal(folder, bundle, work):
    ledger = folder / "broadcast-seats.json"
    if not ledger.exists():
        return
    submissions = {sub["userId"]: sub for sub in bundle["submissions"]}
    entries = {entry["id"] for entry in work["entries"]}
    papers = []
    for seat in read(ledger):
        entry_id = submissions[seat["creator"]]["id"]
        if entry_id not in entries:
            raise ValueError("Broadcast paper has no matching verified wall entry.")
        choices = read(folder / (seat["role"] + "-choices.json"))["revision"]
        papers.append({"paper": seat["paper"], "entryId": entry_id,
                       "decision": {key: choices[key] for key in ("layout", "action", "scores")}})
    native = bundle["battle"]
    save(folder / "broadcast-reveal.json", {"battle": native["id"], "round": native["roundId"],
         "phase": "reveal", "wallId": work["id"], "commitment": work["commitment"], "papers": papers})
    deliver(folder)
