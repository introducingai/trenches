"""Check outline invariants and independent JavaScript/Python canonical equivalence."""
import json
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path
from colophon import colophon


ROOT = Path(__file__).resolve().parent
labels = [
    ['Trench #3132', 'Returned enclosure'],
    ['Console #0744', 'Contour / Captionist'],
    ['Dr. Graft', 'Contour / Vandal'],
    ['Avózinha', 'Assembly / Billposter'],
    ['The "return" & the <cut>', 'Study', 'Unsigned', "Owner’s record"],
]
js = """import {colophon} from './colophon.mjs'; import {readFileSync} from 'node:fs';
process.stdout.write(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(args=>colophon(...args))));"""
other = subprocess.check_output(['node', '--input-type=module', '-e', js], cwd=ROOT,
                                input=json.dumps(labels).encode())
for args, js_output in zip(labels, json.loads(other), strict=True):
    svg = colophon(*args)
    assert svg == js_output
    group = ET.fromstring(svg)
    assert group.attrib['aria-label'] == group.find('title').text
    assert group.find('.//text') is None
    outlines = {p.attrib['id'] for p in group.findall('.//path')}
    assert all(u.attrib['{http://www.w3.org/1999/xlink}href'][1:] in outlines
               for u in group.findall('.//use'))
print('Five cases passed byte-for-byte in Python and JavaScript, including diacritics and XML escaping.')
