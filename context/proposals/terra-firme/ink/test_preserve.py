import json
import unittest
from hashlib import sha256
from preserve import HERE, inspect, near_signal, SIGNAL

class MasterTest(unittest.TestCase):
    def setUp(self):
        self.records = json.loads((HERE / 'masters.json').read_text())['drawings']

    def test_full_colour_is_the_source(self):
        cases = {'Dome.svg': (88, 24, []), 'Hook.svg': (107, 24, ['#E3491B', '#F65D1C'])}
        for name, expected in cases.items():
            with self.subTest(name=name):
                self.assertEqual(inspect((HERE / name).read_bytes(), self.records[name]), expected)

    def test_recolour_or_contour_edit_needs_a_separate_revision(self):
        data = (HERE / 'Dome.svg').read_bytes()
        record = self.records['Dome.svg']
        for changed in (data.replace(b'#D8AD84', b'#CCB8A0'), data.replace(b'M0 0H627', b'M1 0H627')):
            with self.assertRaisesRegex(ValueError, 'master changed'):
                inspect(changed, record)

    def test_hash_alone_cannot_silently_update_the_swatches(self):
        changed = (HERE / 'Dome.svg').read_bytes().replace(b'#D8AD84', b'#CCB8A0')
        with self.assertRaisesRegex(ValueError, 'swatch list changed'):
            inspect(changed, dict(self.records['Dome.svg'], sha256=sha256(changed).hexdigest()))

    def test_plate_signal_threshold(self):
        self.assertTrue(near_signal(SIGNAL))
        self.assertTrue(near_signal('#CA4723'))
        self.assertFalse(near_signal('#C94723'))

if __name__ == '__main__':
    unittest.main()
