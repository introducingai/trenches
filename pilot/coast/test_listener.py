import unittest,json
from pathlib import Path
from listener import distil,digest
class Checks(unittest.TestCase):
 def setUp(self): self.d=json.loads(Path(__file__).with_name('sample.json').read_text())
 def test_match(self):
  r=distil(self.d);self.assertEqual(r['walls'],[0,2,3]);self.assertEqual(r,distil(self.d))
  self.assertEqual(r.pop('sha256'),digest(r));self.assertNotIn('sample-a',str(r))
 def test_repeat(self):
  arr=self.d['current']['bluesky']['posts'];arr.extend(arr)
  self.assertEqual(distil(self.d)['audit'][0]['current'][0],1)
 def test_quiet(self):
  self.d['current']={'bluesky':self.d['current']['bluesky']}
  self.assertEqual(distil(self.d)['state'],'quiet')
 def test_moderation(self):
  del self.d['candidates'][0]['review'];self.assertNotIn('brief',distil(self.d))
 def test_growth(self):
  self.d['previous']=self.d['current'];self.assertEqual(distil(self.d)['state'],'quiet')
 def test_clock(self):
  self.d['bounds'][0]=self.d['bounds'][1]
  with self.assertRaises(ValueError):distil(self.d)
