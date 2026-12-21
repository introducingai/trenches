"""Run the real synthesizer with tiny JPEG marker fixtures, no artwork needed."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import cover
import replay


class TestCover(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.root = p = Path(tmp.name)
        image = p / "a.jpg"
        image.write_bytes(b"\xff\xd8\xffA\xff\xd9")
        score = Path(__file__).with_name("First-duet.json")
        doc, waves = replay.replay(score.read_bytes(), (43, 9709))
        (p / "second.json").write_bytes(cover.encode(doc))
        (p / "a.wav").write_bytes(waves[0])
        (p / "b.wav").write_bytes(waves[1])
        cls.first = image, score, p / "a.wav", p / "a.json"
        cls.second = image, p / "second.json", p / "b.wav", p / "b.json", p / "a.json"
        cls.a = cover.run("make", *cls.first)
        cls.b = cover.run("make", *cls.second)

    def test_round_trip_and_parent(self):
        self.assertEqual(cover.run("check", *self.first), self.a)
        self.assertEqual(cover.run("check", *self.second), self.b)
        self.assertEqual(cover.read(self.second[3])["previous"], self.a)
        self.assertEqual(cover.read(self.first[3])["rights"], "unreviewed")

    def test_substitutions(self):
        image, score, audio, record = self.first
        other = self.root / "different.jpg"
        other.write_bytes(b"\xff\xd8\xffB\xff\xd9")
        spaced = self.root / "spaced.json"
        spaced.write_bytes(score.read_bytes() + b" ")
        for changed in ((other, score, audio), (image, spaced, audio),
                        (image, score, self.second[2])):
            with self.subTest(files=changed), self.assertRaises(ValueError):
                cover.run("check", *changed, record)

    def test_bad_prior(self):
        invalid = self.root / "edited.json"
        fields = cover.read(self.first[3])
        fields["coverSha256"] = "0x" + "1"*64
        invalid.write_bytes(cover.encode(fields))
        with self.assertRaisesRegex(ValueError, "ID differs"):
            cover.read(invalid)
        with self.assertRaisesRegex(ValueError, "preceding take"):
            cover.run("check", *self.second[:4], self.second[3])
        with self.assertRaisesRegex(ValueError, "prior link"):
            cover.run("check", *self.second[:4])
