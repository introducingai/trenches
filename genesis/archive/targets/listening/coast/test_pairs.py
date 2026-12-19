import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from pairs import ROOT, catalogue, STUDIES


class TestPairs(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        files = ['residents/rig/rig.json', 'residents/rig/founders.json']
        files += [f'parcels/recipes/{s[0]}.{ext}' for s in STUDIES for ext in ('json','bin')]
        for name in files:
            f = self.root / name
            f.parent.mkdir(exist_ok=True, parents=True)
            f.write_bytes((ROOT / name).read_bytes())

    def test_stable(self):
        a = catalogue(self.root)
        self.assertEqual(a, catalogue(self.root))
        self.assertEqual([p['trenchId'] for p in a['pairs']], [3132,9,43,6])

    def test_tamper(self):
        f = self.root / 'parcels/recipes/9.bin'
        f.write_bytes(f.read_bytes()[:-1] + bytes([f.read_bytes()[-1] ^ 1]))
        self.assertRaises(ValueError, catalogue, self.root)

    def test_wrong_disc(self):
        f = self.root / 'residents/rig/rig.json'
        data = json.loads(f.read_text())
        data['families']['1'] = 'squares'
        f.write_text(json.dumps(data))
        self.assertRaises(ValueError, catalogue, self.root)

    def test_duplicate(self):
        f = self.root / 'residents/rig/founders.json'
        data = json.loads(f.read_text())
        data['console']['trench'] = 6
        f.write_text(json.dumps(data))
        self.assertRaises(ValueError, catalogue, self.root)


if __name__ == '__main__':
    unittest.main()
