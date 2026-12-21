"""Known vectors from the Press 73 JavaScript renderer and malformed inputs."""

import json
from pathlib import Path
import unittest
import replay as reader


EXAMPLE = Path(__file__).with_name("First-duet.json").read_bytes()


def changed(*, reseal=False, **edits):
    doc = json.loads(EXAMPLE)
    row = doc["turns"][0]
    row.update(edits)
    if reseal:
        row["head"] = reader.commitment(row)
    return json.dumps(doc).encode()


class TestReader(unittest.TestCase):
    def test_two_take_round_trip(self):
        record, audio = reader.replay(EXAMPLE, (43, 9709))
        self.assertEqual([1382444, 1382444], list(map(len, audio)))
        self.assertEqual(reader.sha(audio[0]),
                         "0x5d5574755b6ecc371218cbc7e2ce9069c6b45c32eff6f15192ba9d7473612b41")
        self.assertEqual(reader.sha(audio[1]),
                         "0x91920741aee5f58d606fb99ca94dc40fd680e5b6d0c39fce9db7eb002a299b60")
        second = record["turns"][1]
        self.assertEqual(second["input"], 20814)
        self.assertEqual(second["head"],
                         "0xd420c5b2e5d7251ecd8a2be52a1da142aa89f3cf85f6d461c092a904c43e5252")
        data = json.dumps(record).encode()
        self.assertEqual(reader.replay(data, compare=audio[-1]), (record, audio))
        second["parent"] = record["turns"][0]["parent"]
        with self.assertRaisesRegex(ValueError, "previous cue"):
            reader.parse(json.dumps(record).encode())

    def test_rounding(self):
        self.assertEqual(reader.sample24(-16384), -4194303)
        self.assertEqual(reader.sample24(16384), 4194304)

    def test_shape_and_history(self):
        doc = json.loads(EXAMPLE)
        altered = [
            EXAMPLE + b"junk", EXAMPLE + b" " * 32768, EXAMPLE[:-1], b"[]", b"\xff",
            EXAMPLE.replace(b'"turn": 1', b'"turn": 1, "turn": 1'),
            json.dumps(dict(doc, score=None)).encode(),
            json.dumps(dict(doc, schema="unknown")).encode(),
            json.dumps(dict(doc, turns=[])).encode(),
            json.dumps(dict(doc, turns=doc["turns"]*33)).encode(),
            changed(turn=True), changed(room=9.0), changed(input=20327),
            changed(hz=20815), changed(extra="unexpected"), changed(turn=2),
            changed(room=6, hz=20326), changed(parent="0x"+"11"*32),
            changed(head="0x"+"ff"*32), changed(wavSha256=None),
        ]
        for index, data in enumerate(altered):
            with self.subTest(index=index), self.assertRaises(ValueError):
                reader.parse(data)

    def test_recomputed_commitment_still_requires_correct_audio(self):
        forged = changed(reseal=True, wavSha256="0x" + "11"*32)
        with self.assertRaisesRegex(ValueError, "differs from replay"):
            reader.replay(forged)

    def test_supplied_file_must_match(self):
        with self.assertRaisesRegex(ValueError, "supplied WAV differs"):
            reader.replay(EXAMPLE, compare=b"RIFF")

    def test_reply_requires_another_room_and_known_mode(self):
        for pair in ((9, 20814), (43, 9708), (10, 20326)):
            with self.assertRaises(ValueError):
                reader.replay(EXAMPLE, answer=pair)


if __name__ == "__main__":
    unittest.main()
