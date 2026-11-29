import base64
from contextlib import redirect_stderr
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import broadcast


class CommissionBroadcastTests(unittest.TestCase):
    def test_private_mapping_accepted_art_and_verified_reveal_retry_in_order(self):
        with tempfile.TemporaryDirectory() as raw, patch.dict("os.environ", TRENCHES_COMMISSION_KEY="test"):
            folder = Path(raw)
            seats = [{"character": "captionist"}, {"character": "vandal"}]
            people = [{"id": "seat-43"}, {"id": "seat-59"}]
            entries = [{"scene": {"nodes": [{"id": seat["character"][0]}]}} for seat in seats]
            for role in ["captionist", "vandal"]:
                (folder / (role + "-draft.png")).write_bytes(b"opening " + role.encode())
                (folder / (role + ".png")).write_bytes(b"revision " + role.encode())
                (folder / (role + "-choices.json")).write_text(json.dumps(
                    {"revision": {"layout": "B", "action": "recaption", "scores": [1.1, 1.2]},
                     "parent": {"privateMarker": "excluded"}}))
            native = {"id": "id", "roundId": "round", "startsAt": "2026-01-01T02:03:04.123Z",
                      "mutationRevealsAt": "2026-01-01T02:03:34.123Z", "endsAt": "2026-01-01T02:04:04.123Z"}
            bundle = {"battle": native, "submissions": [{"userId": p["id"], "id": "art-" + p["id"]} for p in people]}
            work = {"id": 7, "commitment": "c" * 64, "entries": [{"id": sub["id"]} for sub in bundle["submissions"]]}
            with patch.object(broadcast.hang, "req", side_effect=OSError), redirect_stderr(io.StringIO()):
                studio = broadcast.Broadcast(folder, native, seats, people)
                studio.opening(native, seats, entries, "Rumor")
                studio.revision("Move one line", seats, entries)
                studio.vote({"votingEndsAt": "2026-01-01T02:05:34.123Z"})
                studio.send.shutdown()
                broadcast.reveal(folder, bundle, work)
            self.assertTrue(broadcast.has_pending(folder))
            sent = []
            def send(path, packet, key, timeout):
                self.assertEqual(path, broadcast.ROUTE)
                self.assertEqual(key, "test")
                sent.append(packet)
            with patch.object(broadcast.hang, "req", side_effect=send):
                broadcast.deliver(folder)
                broadcast.deliver(folder)
            self.assertFalse(broadcast.has_pending(folder))
            self.assertEqual([p["phase"] for p in sent], ["opening", "revision", "vote", "reveal"])
            opening, revision, vote, reveal = sent
            self.assertIsNone(opening["voteEndsAt"])
            self.assertEqual(opening["halfwayAt"] - opening["startsAt"], 30_000)
            self.assertEqual(vote["voteEndsAt"] - opening["endsAt"], 90_000)
            self.assertEqual(reveal["wallId"], 7)
            self.assertEqual(reveal["commitment"], work["commitment"])
            self.assertEqual([p["paper"] for p in opening["papers"]], ["A", "B"])
            by_creator = {p["id"]: s["character"] for p, s in zip(people, seats)}
            for first, second, final in zip(opening["papers"], revision["papers"], reveal["papers"]):
                role = by_creator[first["creator"]]
                self.assertEqual(first["paper"], second["paper"])
                self.assertEqual(first["paper"], final["paper"])
                self.assertEqual(base64.b64decode(first["image"].partition(",")[2]), b"opening " + role.encode())
                self.assertEqual(base64.b64decode(second["image"].partition(",")[2]), b"revision " + role.encode())
                self.assertEqual(final["entryId"], "art-" + first["creator"])
                self.assertNotIn("localImage", first)
                self.assertNotIn("creator", second)
                self.assertEqual(final["decision"], {"layout": "B", "action": "recaption", "scores": [1.1, 1.2]})


if __name__ == "__main__":
    unittest.main()
